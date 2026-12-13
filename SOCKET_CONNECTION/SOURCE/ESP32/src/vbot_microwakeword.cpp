#if defined(VBOT_ENABLE_MICROWAKEWORD) && VBOT_ENABLE_MICROWAKEWORD

#include <Arduino.h>
#include <ArduinoJson.h>
#include <LittleFS.h>
#include <Preferences.h>
#include <esp_heap_caps.h>
#include <freertos/FreeRTOS.h>
#include <freertos/semphr.h>
#include <atomic>
#include <cmath>
#include <memory>
#include <new>

#include "tensorflow/lite/experimental/microfrontend/lib/frontend_util.h"
#include "tensorflow/lite/micro/micro_interpreter.h"
#include "tensorflow/lite/micro/micro_mutable_op_resolver.h"
#include "tensorflow/lite/micro/micro_resource_variable.h"
#include "tensorflow/lite/schema/schema_generated.h"
#include "tensorflow/lite/schema/schema_utils.h"

#include "vbot_wakenet.h"

namespace {
struct MicroWakeWordModel {
  const char *key;
  const char *name;
  const uint8_t *data;
  size_t arenaSize;
  unsigned stepMs;
  size_t windowSize;
  float cutoff;
  const char *filename;
};

#include "vbot_mww_model.h"
static_assert(sizeof(kWakeModels) / sizeof(kWakeModels[0]) == WAKENET_DEFAULT_MODEL_COUNT);

constexpr size_t kFeatureCount = 40;
constexpr size_t kVariableArenaSize = 2048;
constexpr char kTag[] = "microWakeWord";
constexpr size_t kMaxManifestSize = 2048;
constexpr size_t kMaxModelSize = 256 * 1024;
constexpr size_t kMaxArenaSize = 256 * 1024;
constexpr char kCustomDirectory[] = "/microwakeword";

struct CustomModel {
  WakeNetCustomSlot slot;
  size_t offset = 0;
  size_t arenaSize = 0;
  unsigned stepMs = 0;
  size_t windowSize = 0;
  float cutoff = 0;
};

struct ModelRuntime {
  tflite::MicroInterpreter *interpreter = nullptr;
  TfLiteTensor *input = nullptr;
  TfLiteTensor *output = nullptr;
  uint8_t *arena = nullptr;
  uint8_t *variableArena = nullptr;

  void clear() {
    delete interpreter;
    heap_caps_free(arena);
    heap_caps_free(variableArena);
    interpreter = nullptr;
    input = nullptr;
    output = nullptr;
    arena = nullptr;
    variableArena = nullptr;
  }

  ~ModelRuntime() { clear(); }
};

tflite::MicroMutableOpResolver<20> resolver;
ModelRuntime runtime;
CustomModel customModels[WAKENET_MAX_CUSTOM_MODELS];
MicroWakeWordModel selectedCustom{};
uint8_t *customData = nullptr;
FrontendState frontend{};
size_t featureIndex = 0;
WakeNetModelId activeId = WAKENET_MODEL_HILILI_TTS;
const MicroWakeWordModel *activeModel = nullptr;
uint8_t probabilities[255]{};
static_assert(kMaxWindowSize <= sizeof(probabilities));
size_t probabilityIndex = 0;
size_t probabilityCount = 0;
uint32_t probabilitySum = 0;
constexpr char kSensitivityNamespace[] = "vbot";
constexpr uint32_t kCutoffScale = 1000000;
std::atomic<uint32_t> sensitivityOverrides[WAKENET_MODEL_COUNT]{};
uint32_t previousSensitivity = 0;
void (*nvsLockCallback)() = nullptr;
void (*nvsUnlockCallback)() = nullptr;
SemaphoreHandle_t mwwMutex = nullptr;
portMUX_TYPE mwwInitMux = portMUX_INITIALIZER_UNLOCKED;

void ensureMwwMutex() {
  if (mwwMutex) return;
  SemaphoreHandle_t created = xSemaphoreCreateRecursiveMutex();
  portENTER_CRITICAL(&mwwInitMux);
  if (!mwwMutex) {
    mwwMutex = created;
    created = nullptr;
  }
  portEXIT_CRITICAL(&mwwInitMux);
  if (created) vSemaphoreDelete(created);
}

struct MwwLock {
  bool locked = false;
  explicit MwwLock(TickType_t wait = portMAX_DELAY) {
    ensureMwwMutex();
    if (mwwMutex && xSemaphoreTakeRecursive(mwwMutex, wait) == pdTRUE) {
      locked = true;
    }
  }
  ~MwwLock() {
    if (locked && mwwMutex) xSemaphoreGiveRecursive(mwwMutex);
  }
};

void clearProbabilities() {
  memset(probabilities, 0, sizeof(probabilities));
  probabilityIndex = 0;
  probabilityCount = 0;
  probabilitySum = 0;
}

void registerOps() {
  static bool registered = false;
  if (registered) return;
  registered = true;
  resolver.AddCallOnce();
  resolver.AddVarHandle();
  resolver.AddReshape();
  resolver.AddReadVariable();
  resolver.AddStridedSlice();
  resolver.AddConcatenation();
  resolver.AddAssignVariable();
  resolver.AddConv2D();
  resolver.AddMul();
  resolver.AddAdd();
  resolver.AddMean();
  resolver.AddFullyConnected();
  resolver.AddLogistic();
  resolver.AddQuantize();
  resolver.AddDepthwiseConv2D();
  resolver.AddAveragePool2D();
  resolver.AddMaxPool2D();
  resolver.AddPad();
  resolver.AddPack();
  resolver.AddSplitV();
}

bool setupFrontend(const MicroWakeWordModel &model) {
  FrontendConfig config{};
  FrontendFillConfigWithDefaults(&config);
  config.window.size_ms = 30;
  config.window.step_size_ms = model.stepMs;
  config.filterbank.num_channels = kFeatureCount;
  config.filterbank.lower_band_limit = 125.0f;
  config.filterbank.upper_band_limit = 7500.0f;
  config.noise_reduction.smoothing_bits = 10;
  config.noise_reduction.even_smoothing = 0.025f;
  config.noise_reduction.odd_smoothing = 0.06f;
  config.noise_reduction.min_signal_remaining = 0.05f;
  config.pcan_gain_control.enable_pcan = 1;
  config.pcan_gain_control.strength = 0.95f;
  config.pcan_gain_control.offset = 80.0f;
  config.pcan_gain_control.gain_bits = 21;
  config.log_scale.enable_log = 1;
  config.log_scale.scale_shift = 6;
  return FrontendPopulateState(&config, &frontend, 16000);
}

bool setupModel(const MicroWakeWordModel &selected, ModelRuntime &target) {
  const auto *model = tflite::GetModel(selected.data);
  if (model->version() != TFLITE_SCHEMA_VERSION) return false;
  // Căn chỉnh 16-byte cho ESP32-S3 PIE/SIMD; đặt variableArena (2KB) trên Internal SRAM để giảm cache miss
  target.arena = static_cast<uint8_t *>(heap_caps_aligned_alloc(16, selected.arenaSize, MALLOC_CAP_SPIRAM | MALLOC_CAP_8BIT));
  target.variableArena = static_cast<uint8_t *>(heap_caps_aligned_alloc(16, kVariableArenaSize, MALLOC_CAP_INTERNAL | MALLOC_CAP_8BIT));
  if (!target.variableArena) {
    target.variableArena = static_cast<uint8_t *>(heap_caps_aligned_alloc(16, kVariableArenaSize, MALLOC_CAP_SPIRAM | MALLOC_CAP_8BIT));
  }
  if (!target.arena || !target.variableArena) return false;
  registerOps();
  auto *allocator = tflite::MicroAllocator::Create(target.variableArena, kVariableArenaSize);
  if (!allocator) return false;
  auto *variables = tflite::MicroResourceVariables::Create(allocator, 20);
  if (!variables) return false;
  target.interpreter = new (std::nothrow) tflite::MicroInterpreter(model, resolver, target.arena, selected.arenaSize, variables);
  if (!target.interpreter || target.interpreter->AllocateTensors() != kTfLiteOk) return false;
  target.input = target.interpreter->input(0);
  target.output = target.interpreter->output(0);
  const auto *input = target.input;
  const auto *output = target.output;
  return input && input->type == kTfLiteInt8 && input->dims && input->dims->size == 3 &&
         input->dims->data[0] == 1 && input->dims->data[1] > 0 &&
         input->dims->data[2] == kFeatureCount &&
         output && output->type == kTfLiteUInt8 && output->bytes == 1;
}

void setSlotPath(WakeNetCustomSlot &slot, uint8_t index) {
  slot.slot = index;
  snprintf(slot.filename, sizeof(slot.filename), "%s/%u.model", kCustomDirectory, index);
  snprintf(slot.key, sizeof(slot.key), "mww_custom_%u", index + 1);
}

// The WebUI sends a little-endian JSON length, the manifest, then the model.
bool readCustomMetadata(const char *path, CustomModel &model) {
  File file = LittleFS.open(path, "r");
  uint8_t prefix[4];
  if (!file || file.read(prefix, sizeof(prefix)) != sizeof(prefix)) return false;
  const uint32_t length = prefix[0] | (uint32_t(prefix[1]) << 8) |
                          (uint32_t(prefix[2]) << 16) | (uint32_t(prefix[3]) << 24);
  if (!length || length > kMaxManifestSize || file.size() <= sizeof(prefix) + length) return false;
  model.offset = sizeof(prefix) + length;
  model.slot.size = file.size() - model.offset;
  if (model.slot.size < 8 || model.slot.size > kMaxModelSize) return false;
  std::unique_ptr<char[]> manifest(new (std::nothrow) char[length]);
  if (!manifest || file.read(reinterpret_cast<uint8_t *>(manifest.get()), length) != length) return false;
  JsonDocument doc;
  if (deserializeJson(doc, manifest.get(), length, DeserializationOption::NestingLimit(8))) return false;
  if (strcmp(doc["type"] | "", "micro") != 0 || (doc["version"] | 0) != 2) return false;
  const char *name = doc["wake_word"] | "";
  auto settings = doc["micro"];
  const unsigned step = settings["feature_step_size"] | 0u;
  const unsigned window = settings["sliding_window_size"] | 0u;
  const unsigned arena = settings["tensor_arena_size"] | 0u;
  const float cutoff = settings["probability_cutoff"] | 0.0f;
  if (!name[0] || strlen(name) >= sizeof(model.slot.name) || step < 1 || step > 30 ||
      window < 1 || window > sizeof(probabilities) || arena < 1024 || arena > kMaxArenaSize ||
      !(cutoff > 0.0f && cutoff <= 1.0f)) return false;
  strlcpy(model.slot.name, name, sizeof(model.slot.name));
  const char *uploadedName = doc["original_model_filename"] | "";
  String filename = uploadedName;
  if (!filename.length()) {
    // Packages saved by older firmware include the manifest's model path.
    filename = doc["model"] | "";
    const int suffix = filename.indexOf('?');
    if (suffix >= 0) filename.remove(suffix);
    const int slash = max(filename.lastIndexOf('/'), filename.lastIndexOf('\\'));
    if (slash >= 0) filename.remove(0, slash + 1);
  }
  const size_t filenameLength = filename.length();
  const bool validFilename = filenameLength > 7 && filenameLength < sizeof(model.slot.modelFilename) &&
      filename.indexOf('/') < 0 && filename.indexOf('\\') < 0 &&
      strcasecmp(filename.c_str() + filenameLength - 7, ".tflite") == 0;
  if (uploadedName[0] && !validFilename) return false;
  if (validFilename) strlcpy(model.slot.modelFilename, filename.c_str(), sizeof(model.slot.modelFilename));
  model.stepMs = step;
  model.windowSize = window;
  model.arenaSize = arena;
  model.cutoff = cutoff;
  return true;
}

uint8_t *loadCustomData(const char *path, const CustomModel &model) {
  File file = LittleFS.open(path, "r");
  if (!file || file.size() != model.offset + model.slot.size || !file.seek(model.offset)) return nullptr;
  auto *data = static_cast<uint8_t *>(heap_caps_aligned_alloc(16, model.slot.size, MALLOC_CAP_SPIRAM | MALLOC_CAP_8BIT));
  if (!data) return nullptr;
  if (file.read(data, model.slot.size) == model.slot.size) {
    flatbuffers::Verifier verifier(data, model.slot.size);
    if (tflite::VerifyModelBuffer(verifier)) return data;
  }
  heap_caps_free(data);
  return nullptr;
}

MicroWakeWordModel customDescriptor(const CustomModel &model, const uint8_t *data) {
  return {model.slot.key, model.slot.name, data, model.arenaSize,
          model.stepMs, model.windowSize, model.cutoff, model.slot.modelFilename};
}

bool validateCustomModel(const CustomModel &metadata, const uint8_t *data) {
  const auto *model = tflite::GetModel(data);
  if (model->version() != TFLITE_SCHEMA_VERSION || !model->operator_codes() ||
      !model->subgraphs() || !model->subgraphs()->size()) return false;
  const auto *graph = model->subgraphs()->Get(0);
  if (!graph->inputs() || graph->inputs()->size() != 1 ||
      !graph->outputs() || graph->outputs()->size() != 1) return false;
  registerOps();
  for (const auto *code : *model->operator_codes()) {
    if (!resolver.FindOp(tflite::GetBuiltinCode(code))) return false;
  }
  ModelRuntime test;
  return setupModel(customDescriptor(metadata, data), test);
}

const MicroWakeWordModel &modelFor(WakeNetModelId id) {
  return kWakeModels[id < WAKENET_DEFAULT_MODEL_COUNT ? id : WAKENET_MODEL_HILILI_TTS];
}

void sensitivityKey(uint8_t id, char (&key)[8]) {
  snprintf(key, sizeof(key), "mww_s%u", id);
}

bool validOverride(uint32_t value) {
  return (value & 0xff) && (value >> 8) && (value >> 8) <= kCutoffScale;
}

MicroWakeWordSensitivity effectiveSensitivity(uint32_t value, MicroWakeWordSensitivity defaults) {
  if (!value) return defaults;
  return {float(value >> 8) / kCutoffScale, static_cast<uint8_t>(value)};
}

bool storeSensitivity(uint8_t id, uint32_t value) {
  if (nvsLockCallback) nvsLockCallback();
  Preferences preferences;
  if (!preferences.begin(kSensitivityNamespace, false)) {
    if (nvsUnlockCallback) nvsUnlockCallback();
    return false;
  }
  char key[8];
  sensitivityKey(id, key);
  const bool saved = value ? preferences.putUInt(key, value) == sizeof(value)
                           : !preferences.isKey(key) || preferences.remove(key);
  preferences.end();
  if (nvsUnlockCallback) nvsUnlockCallback();
  if (saved) sensitivityOverrides[id].store(value, std::memory_order_relaxed);
  return saved;
}
}  // namespace

void vbot_microwakeword_set_nvs_locker(void (*lockFn)(), void (*unlockFn)()) {
  nvsLockCallback = lockFn;
  nvsUnlockCallback = unlockFn;
}

bool vbot_wakenet_is_supported() { return psramFound(); }
const char *vbot_microwakeword_builtin_filename(WakeNetModelId id) { return modelFor(id).filename; }

bool vbot_microwakeword_get_sensitivity(uint8_t id, MicroWakeWordSensitivity &effective,
                                      MicroWakeWordSensitivity &defaults) {
  if (id >= WAKENET_MODEL_COUNT) return false;
  MwwLock lock;
  if (vbot_wakenet_is_custom(id)) {
    const auto &custom = customModels[id - WAKENET_DEFAULT_MODEL_COUNT];
    if (!custom.slot.active) return false;
    defaults = {custom.cutoff, static_cast<uint8_t>(custom.windowSize)};
  } else {
    const auto &model = modelFor(static_cast<WakeNetModelId>(id));
    defaults = {model.cutoff, static_cast<uint8_t>(model.windowSize)};
  }
  effective = effectiveSensitivity(sensitivityOverrides[id].load(std::memory_order_relaxed), defaults);
  return true;
}

bool vbot_microwakeword_set_sensitivity(uint8_t id, const MicroWakeWordSensitivity *settings) {
  MicroWakeWordSensitivity effective{}, defaults{};
  if (!vbot_microwakeword_get_sensitivity(id, effective, defaults)) return false;
  if (!settings) return storeSensitivity(id, 0);
  if (!(settings->cutoff >= 0.000001f && settings->cutoff <= 1.0f) || !settings->window) return false;
  const uint32_t cutoff = lroundf(settings->cutoff * kCutoffScale);
  return storeSensitivity(id, (cutoff << 8) | settings->window);
}
bool vbot_wakenet_is_running() { return activeModel != nullptr; }

bool vbot_wakenet_init(WakeNetModelId id) {
  if (id >= WAKENET_MODEL_COUNT || !vbot_wakenet_is_supported()) return false;
  MwwLock lock;
  if (vbot_wakenet_is_running()) {
    if (activeId == id) return true;
    vbot_wakenet_deinit();
  }
  const MicroWakeWordModel *model = &modelFor(id);
  if (vbot_wakenet_is_custom(id)) {
    const auto &custom = customModels[id - WAKENET_DEFAULT_MODEL_COUNT];
    if (!custom.slot.active) return false;
    customData = loadCustomData(custom.slot.filename, custom);
    if (!customData) return false;
    selectedCustom = customDescriptor(custom, customData);
    model = &selectedCustom;
  }
  if (!setupModel(*model, runtime) || !setupFrontend(*model)) {
    Serial.printf("[%s] Initialization failed: %s\n", kTag, model->name);
    vbot_wakenet_deinit();
    return false;
  }
  activeId = id;
  activeModel = model;
  previousSensitivity = sensitivityOverrides[id].load(std::memory_order_relaxed);
  Serial.printf("[%s] Loaded: %s\n", kTag, model->name);
  return true;
}

void vbot_wakenet_deinit() {
  MwwLock lock;
  activeModel = nullptr;
  runtime.clear();
  heap_caps_free(customData);
  customData = nullptr;
  FrontendFreeStateContents(&frontend);
  frontend = {};
  featureIndex = 0;
  clearProbabilities();
}

void vbot_microwakeword_reset() {
  MwwLock lock;
  if (!vbot_wakenet_is_running()) return;
  if (runtime.interpreter->Reset() != kTfLiteOk) {
    Serial.printf("[%s] Reset failed\n", kTag);
    vbot_wakenet_deinit();
    return;
  }
  FrontendReset(&frontend);
  featureIndex = 0;
  clearProbabilities();
}

bool vbot_wakenet_set_model(WakeNetModelId id) { return vbot_wakenet_init(id); }
WakeNetModelId vbot_wakenet_get_model() { return activeId; }
bool vbot_wakenet_is_custom(uint8_t id) {
  return id >= WAKENET_DEFAULT_MODEL_COUNT && id < WAKENET_MODEL_COUNT;
}

const char *vbot_wakenet_get_model_name(WakeNetModelId id) {
  MwwLock lock;
  if (vbot_wakenet_is_custom(id)) {
    const auto &slot = customModels[id - WAKENET_DEFAULT_MODEL_COUNT].slot;
    if (slot.active) return slot.name;
  }
  return modelFor(id).name;
}

const char *vbot_wakenet_get_model_key(WakeNetModelId id) {
  MwwLock lock;
  if (vbot_wakenet_is_custom(id)) {
    const auto &slot = customModels[id - WAKENET_DEFAULT_MODEL_COUNT].slot;
    if (slot.active) return slot.key;
  }
  return modelFor(id).key;
}

void vbot_wakenet_init_custom_storage() {
  MwwLock lock;
  LittleFS.mkdir(kCustomDirectory);
  for (uint8_t i = 0; i < WAKENET_MAX_CUSTOM_MODELS; ++i) {
    auto &model = customModels[i];
    setSlotPath(model.slot, i);
    model.slot.active = LittleFS.exists(model.slot.filename) &&
                        readCustomMetadata(model.slot.filename, model);
  }
  Preferences preferences;
  if (preferences.begin(kSensitivityNamespace, true)) {
    for (uint8_t id = 0; id < WAKENET_MODEL_COUNT; ++id) {
      char key[8];
      sensitivityKey(id, key);
      const uint32_t value = preferences.getUInt(key, 0);
      if (validOverride(value)) sensitivityOverrides[id].store(value, std::memory_order_relaxed);
    }
    preferences.end();
  }
}

int vbot_wakenet_get_custom_count() {
  MwwLock lock;
  int count = 0;
  for (const auto &model : customModels) count += model.slot.active;
  return count;
}

bool vbot_wakenet_get_custom_slot(uint8_t slot, WakeNetCustomSlot &out) {
  if (slot >= WAKENET_MAX_CUSTOM_MODELS) return false;
  MwwLock lock;
  out = customModels[slot].slot;
  return true;
}

bool vbot_wakenet_add_custom_model(const char *tempFilePath, const char *, String &error) {
  uint8_t index = WAKENET_MAX_CUSTOM_MODELS;
  {
    MwwLock lock;
    for (uint8_t i = 0; i < WAKENET_MAX_CUSTOM_MODELS; ++i) {
      if (!customModels[i].slot.active) {
        index = i;
        break;
      }
    }
  }
  if (index == WAKENET_MAX_CUSTOM_MODELS) {
    error = "Đã đủ 5 hotword tùy chỉnh.";
    return false;
  }
  CustomModel model;
  setSlotPath(model.slot, index);
  if (!readCustomMetadata(tempFilePath, model)) {
    error = "Cần tệp .tflite microWakeWord v2 (tối đa 256 KiB) và manifest .json hợp lệ.";
    return false;
  }
  auto *data = loadCustomData(tempFilePath, model);
  bool valid = false;
  if (data) {
    MwwLock lock; // registerOps()/resolver truy cập an toàn
    valid = validateCustomModel(model, data);
  }
  heap_caps_free(data);
  if (!valid) {
    error = "Model không tương thích hoặc không đủ tensor arena theo manifest.";
    return false;
  }
  if (!storeSensitivity(WAKENET_DEFAULT_MODEL_COUNT + index, 0)) {
    error = "Không đặt lại được độ nhạy cho slot mới.";
    return false;
  }
  LittleFS.mkdir(kCustomDirectory);
  if (!LittleFS.rename(tempFilePath, model.slot.filename)) {
    error = "Không lưu được hotword vào LittleFS.";
    return false;
  }
  MwwLock lock;
  model.slot.active = true;
  customModels[index] = model;
  return true;
}

bool vbot_wakenet_delete_custom_model(uint8_t slot, String &error) {
  if (slot >= WAKENET_MAX_CUSTOM_MODELS) {
    error = "Slot hotword không tồn tại.";
    return false;
  }
  MwwLock lock;
  if (!customModels[slot].slot.active) {
    error = "Slot hotword không tồn tại.";
    return false;
  }
  if (activeModel && activeId == static_cast<WakeNetModelId>(WAKENET_DEFAULT_MODEL_COUNT + slot)) {
    vbot_wakenet_deinit();
  }
  auto &model = customModels[slot];
  if (!LittleFS.remove(model.slot.filename)) {
    error = "Không xóa được hotword khỏi LittleFS.";
    return false;
  }
  model = CustomModel();
  setSlotPath(model.slot, slot);
  storeSensitivity(WAKENET_DEFAULT_MODEL_COUNT + slot, 0);
  return true;
}

bool vbot_wakenet_feed(const int16_t *samples, size_t count) {
  if (!samples || !count) return false;
  MwwLock lock(pdMS_TO_TICKS(5));
  if (!lock.locked || !activeModel || !runtime.interpreter || !runtime.input || !runtime.output) return false;
  const auto &model = *activeModel;
  const uint32_t overrideValue = sensitivityOverrides[activeId].load(std::memory_order_relaxed);
  if (overrideValue != previousSensitivity) {
    clearProbabilities();
    previousSensitivity = overrideValue;
  }
  const auto sensitivity = effectiveSensitivity(overrideValue, {model.cutoff, static_cast<uint8_t>(model.windowSize)});
  bool detected = false;
  while (count > 0) {
    size_t consumed = 0;
    const FrontendOutput features = FrontendProcessSamples(&frontend, samples, count, &consumed);
    if (!consumed) break;
    samples += consumed;
    count -= consumed;
    if (features.size != kFeatureCount) continue;

    int8_t *destination = runtime.input->data.int8 + kFeatureCount * featureIndex;
    for (size_t i = 0; i < kFeatureCount; ++i) {
      // Convert the frontend output to the int8 features used by microWakeWord v2.
      const int32_t value = (features.values[i] * 256 + 333) / 666 - 128;
      destination[i] = constrain(value, -128, 127);
    }
    if (++featureIndex < static_cast<size_t>(runtime.input->dims->data[1])) continue;
    featureIndex = 0;
    if (runtime.interpreter->Invoke() != kTfLiteOk) {
      Serial.printf("[%s] Inference failed\n", kTag);
      vbot_wakenet_deinit();
      return false;
    }

    const uint8_t probability = runtime.output->data.uint8[0];
    probabilitySum -= probabilities[probabilityIndex];
    probabilities[probabilityIndex] = probability;
    probabilitySum += probability;
    probabilityIndex = (probabilityIndex + 1) % sensitivity.window;
    if (probabilityCount < sensitivity.window) ++probabilityCount;
    if (probabilityCount == sensitivity.window && probabilitySum >= sensitivity.cutoff * 255 * sensitivity.window) {
      detected = true;
      clearProbabilities();
      break;
    }
  }
  return detected;
}

#endif
