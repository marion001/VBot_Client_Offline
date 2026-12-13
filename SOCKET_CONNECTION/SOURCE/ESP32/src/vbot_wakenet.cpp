//Code By: Vũ Tuyển
//Designed by: BootstrapMade
//GitHub VBot: https://github.com/marion001/VBot_Offline.git
//Facebook Group: https://www.facebook.com/groups/1148385343358824
//Facebook: https://www.facebook.com/TWFyaW9uMDAx
//Email: VBot.Assistant@gmail.com

#include "vbot_wakenet.h"



#if !VBOT_ENABLE_MICROWAKEWORD
static struct {
  const char *key;
  const char *displayName;
} DEFAULT_MODEL_METADATA[WAKENET_DEFAULT_MODEL_COUNT] = {
  {"wn9_hilili_tts", "Hi Lily (wn9_hilili_tts) [Mặc định]"},
  {"wn9_alexa",      "Alexa (wn9_alexa)"},
  {"wn9_sophia_tts", "Sophia (wn9_sophia_tts)"},
  {"wn9_jarvis_tts", "Jarvis (wn9_jarvis_tts)"}
};
#endif

#if VBOT_WAKENET_SUPPORTED

#include <LittleFS.h>
#include <ArduinoJson.h>
#include <esp_heap_caps.h>
#include <freertos/FreeRTOS.h>
#include <freertos/semphr.h>

static SemaphoreHandle_t wakenetMutex = nullptr;
static portMUX_TYPE wakenetMutexInitMux = portMUX_INITIALIZER_UNLOCKED;

static void ensure_wakenet_mutex() {
  if (wakenetMutex) return;
  SemaphoreHandle_t created = xSemaphoreCreateRecursiveMutex();
  portENTER_CRITICAL(&wakenetMutexInitMux);
  if (!wakenetMutex) {
    wakenetMutex = created;
    created = nullptr;
  }
  portEXIT_CRITICAL(&wakenetMutexInitMux);
  if (created) vSemaphoreDelete(created);
}

struct WakeNetRecursiveLock {
  WakeNetRecursiveLock() {
    ensure_wakenet_mutex();
    if (wakenetMutex) xSemaphoreTakeRecursive(wakenetMutex, portMAX_DELAY);
  }
  ~WakeNetRecursiveLock() {
    if (wakenetMutex) xSemaphoreGiveRecursive(wakenetMutex);
  }
};

#if __has_include("esp_wn_iface.h") && __has_include("esp_wn_models.h") && __has_include("model_path.h")
extern "C" {
#include "esp_wn_iface.h"
#include "esp_wn_models.h"
#include "model_path.h"
#include "esp_aec.h"
#include "esp_ns.h"
#include "esp_agc.h"
}
#define HAVE_NATIVE_ESP_SR 1
#else
#define HAVE_NATIVE_ESP_SR 0
#endif

static WakeNetCustomSlot customSlots[WAKENET_MAX_CUSTOM_MODELS];
static uint8_t *customBuffers[WAKENET_MAX_CUSTOM_MODELS] = {nullptr};

static WakeNetModelId currentModelId = WAKENET_MODEL_HILILI_TTS;
static volatile bool isRunning = false;

#if HAVE_NATIVE_ESP_SR
static srmodel_list_t *srmodels = nullptr;
static const esp_wn_iface_t *wakenetHandle = nullptr;
static model_iface_data_t *modelData = nullptr;
static int wakenetChunkSize = 512;

static aec_handle_t aecHandle = nullptr;
static SemaphoreHandle_t aecMutex = nullptr;        // Chỉ bảo vệ ring buffer reference (ngắn <50us)
static SemaphoreHandle_t aecProcessMutex = nullptr; // Bảo vệ aecHandle giữa aec_process và aec_deinit
static portMUX_TYPE aecMutexInitMux = portMUX_INITIALIZER_UNLOCKED;
static constexpr size_t AEC_FRAME_SAMPLES = 512;
static constexpr size_t AEC_RING_BUFFER_SIZE = 4096; // 8 frames x 512 samples (~256ms)
static int16_t *aecRefBuffer = nullptr;
static volatile size_t aecRefHead = 0;
static volatile size_t aecRefTail = 0;
static volatile size_t aecRefCount = 0;
static volatile bool aecPlaybackActive = false;
static volatile bool aecInitialized = false;

static void ensure_aec_mutex() {
  if (aecMutex && aecProcessMutex) return;
  SemaphoreHandle_t c1 = aecMutex ? nullptr : xSemaphoreCreateMutex();
  SemaphoreHandle_t c2 = aecProcessMutex ? nullptr : xSemaphoreCreateMutex();
  portENTER_CRITICAL(&aecMutexInitMux);
  if (!aecMutex && c1) { aecMutex = c1; c1 = nullptr; }
  if (!aecProcessMutex && c2) { aecProcessMutex = c2; c2 = nullptr; }
  portEXIT_CRITICAL(&aecMutexInitMux);
  if (c1) vSemaphoreDelete(c1);
  if (c2) vSemaphoreDelete(c2);
}
#endif

static const char *CUSTOM_JSON_PATH = "/models/custom_models.json";

#include <sys/stat.h>

static bool vbot_stat_exists(const char *path) {
  char full[64];
  snprintf(full, sizeof(full), "/littlefs%s", path);
  struct stat st;
  return (stat(full, &st) == 0);
}

static void save_custom_models_json() {
  if (!vbot_stat_exists("/models")) {
    LittleFS.mkdir("/models");
  }
  File f = LittleFS.open(CUSTOM_JSON_PATH, "w");
  if (!f) {
    Serial.println("[WakeNet] Lỗi: Không thể mở file custom_models.json để ghi.");
    return;
  }
  JsonDocument doc;
  JsonArray arr = doc.to<JsonArray>();
  for (int i = 0; i < WAKENET_MAX_CUSTOM_MODELS; i++) {
    if (customSlots[i].active) {
      JsonObject item = arr.add<JsonObject>();
      item["slot"] = customSlots[i].slot;
      item["active"] = true;
      item["key"] = customSlots[i].key;
      item["name"] = customSlots[i].name;
      item["filename"] = customSlots[i].filename;
      item["size"] = customSlots[i].size;
    }
  }
  serializeJson(doc, f);
  f.close();
}

void vbot_wakenet_init_custom_storage() {
  for (int i = 0; i < WAKENET_MAX_CUSTOM_MODELS; i++) {
    customSlots[i].slot = i;
    customSlots[i].active = false;
    customSlots[i].key[0] = '\0';
    customSlots[i].name[0] = '\0';
    customSlots[i].filename[0] = '\0';
    customSlots[i].size = 0;
  }

  if (!vbot_stat_exists("/models")) {
    LittleFS.mkdir("/models");
  }

  // Neu file chua ton tai, tao file json rong de tranh log_e cua vfs_api
  if (!vbot_stat_exists(CUSTOM_JSON_PATH)) {
    File f = LittleFS.open(CUSTOM_JSON_PATH, "w");
    if (f) {
      f.print("[]");
      f.close();
    }
    return;
  }

  File f = LittleFS.open(CUSTOM_JSON_PATH, "r");
  if (!f) return;

  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, f);
  f.close();

  if (err || !doc.is<JsonArray>()) {
    Serial.println("[WakeNet] File custom_models.json không đúng định dạng JSON.");
    return;
  }

  JsonArray arr = doc.as<JsonArray>();
  for (JsonObject item : arr) {
    int slot = item["slot"] | -1;
    if (slot >= 0 && slot < WAKENET_MAX_CUSTOM_MODELS) {
      const char *fname = item["filename"] | "";
      if (fname[0] && LittleFS.exists(fname)) {
        customSlots[slot].active = true;
        customSlots[slot].slot = (uint8_t)slot;
        strlcpy(customSlots[slot].key, item["key"] | "", sizeof(customSlots[slot].key));
        strlcpy(customSlots[slot].name, item["name"] | "", sizeof(customSlots[slot].name));
        strlcpy(customSlots[slot].filename, fname, sizeof(customSlots[slot].filename));
        customSlots[slot].size = item["size"] | 0;
        Serial.printf("[WakeNet] Đã phát hiện Custom Hotword Slot %d: %s (%s)\n",
                      slot, customSlots[slot].name, customSlots[slot].key);
      } else {
        Serial.printf("[WakeNet] Tệp mô hình %s không tồn tại, bỏ qua slot %d\n", fname, slot);
      }
    }
  }
}

int vbot_wakenet_get_custom_count() {
  int count = 0;
  for (int i = 0; i < WAKENET_MAX_CUSTOM_MODELS; i++) {
    if (customSlots[i].active) count++;
  }
  return count;
}

bool vbot_wakenet_get_custom_slot(uint8_t slot, WakeNetCustomSlot &out) {
  if (slot >= WAKENET_MAX_CUSTOM_MODELS) return false;
  out = customSlots[slot];
  return true;
}

bool vbot_wakenet_is_custom(uint8_t modelIdx) {
  return modelIdx >= WAKENET_DEFAULT_MODEL_COUNT && modelIdx < WAKENET_MAX_TOTAL_MODELS;
}

bool vbot_wakenet_is_supported() {
  return psramFound();
}

const char* vbot_wakenet_get_model_key(WakeNetModelId modelId) {
  if (modelId < WAKENET_DEFAULT_MODEL_COUNT) {
    return DEFAULT_MODEL_METADATA[modelId].key;
  }
  uint8_t slot = modelId - WAKENET_DEFAULT_MODEL_COUNT;
  if (slot < WAKENET_MAX_CUSTOM_MODELS && customSlots[slot].active) {
    return customSlots[slot].key;
  }
  return DEFAULT_MODEL_METADATA[WAKENET_MODEL_HILILI_TTS].key;
}

const char* vbot_wakenet_get_model_name(WakeNetModelId modelId) {
  if (modelId < WAKENET_DEFAULT_MODEL_COUNT) {
    return DEFAULT_MODEL_METADATA[modelId].displayName;
  }
  uint8_t slot = modelId - WAKENET_DEFAULT_MODEL_COUNT;
  if (slot < WAKENET_MAX_CUSTOM_MODELS && customSlots[slot].active) {
    return customSlots[slot].name;
  }
  return DEFAULT_MODEL_METADATA[WAKENET_MODEL_HILILI_TTS].displayName;
}

WakeNetModelId vbot_wakenet_get_model() {
  return currentModelId;
}

bool vbot_wakenet_init(WakeNetModelId initialModel) {
  WakeNetRecursiveLock lock;
  if (!vbot_wakenet_is_supported()) {
    Serial.println("[WakeNet] Cảnh báo: Không phát hiện PSRAM, không thể khởi chạy WakeNet.");
    isRunning = false;
    return false;
  }

  if (initialModel >= WAKENET_MAX_TOTAL_MODELS) {
    initialModel = WAKENET_MODEL_HILILI_TTS;
  } else if (vbot_wakenet_is_custom(initialModel)) {
    uint8_t s = initialModel - WAKENET_DEFAULT_MODEL_COUNT;
    if (!customSlots[s].active) {
      Serial.printf("[WakeNet] Custom slot %d chưa được nạp, đưa về mặc định Hi Lily.\n", s);
      initialModel = WAKENET_MODEL_HILILI_TTS;
    }
  }
  currentModelId = initialModel;

#if HAVE_NATIVE_ESP_SR
  if (!srmodels) {
    srmodels = esp_srmodel_init("model");
    if (!srmodels) {
      Serial.println("[WakeNet] Không tìm thấy partition 'model' hoặc file model trên Flash.");
      isRunning = false;
      return false;
    }

    // Nạp các mô hình tùy chỉnh từ LittleFS vào PSRAM và gắn vào danh sách srmodels
    for (int s = 0; s < WAKENET_MAX_CUSTOM_MODELS; s++) {
      if (!customSlots[s].active) continue;
      if (!LittleFS.exists(customSlots[s].filename)) {
        customSlots[s].active = false;
        continue;
      }
      File f = LittleFS.open(customSlots[s].filename, "r");
      if (!f) continue;
      size_t fsize = f.size();
      if (fsize < 1000 || fsize > 2000000) {
        f.close();
        continue;
      }

      if (customBuffers[s]) {
        free(customBuffers[s]);
        customBuffers[s] = nullptr;
      }
      customBuffers[s] = (uint8_t*)heap_caps_malloc(fsize, MALLOC_CAP_SPIRAM | MALLOC_CAP_8BIT);
      if (!customBuffers[s]) {
        Serial.printf("[WakeNet] Không đủ bộ nhớ PSRAM để load custom model slot %d (%u bytes)\n", s, (unsigned)fsize);
        f.close();
        continue;
      }
      size_t readBytes = f.read(customBuffers[s], fsize);
      f.close();
      if (readBytes != fsize) {
        free(customBuffers[s]);
        customBuffers[s] = nullptr;
        continue;
      }

      uint8_t *raw = customBuffers[s];
      int32_t model_num = *(int32_t*)(raw);
      if (model_num < 1 || model_num > 10) {
        free(customBuffers[s]);
        customBuffers[s] = nullptr;
        continue;
      }
      int32_t file_num = *(int32_t*)(raw + 36);
      if (file_num < 1 || file_num > 10 || (size_t)(40 + file_num * 40) > fsize) {
        free(customBuffers[s]);
        customBuffers[s] = nullptr;
        continue;
      }

      srmodel_data_t *cdata = (srmodel_data_t*)calloc(1, sizeof(srmodel_data_t));
      if (!cdata) {
        free(customBuffers[s]);
        customBuffers[s] = nullptr;
        continue;
      }
      cdata->num = file_num;
      cdata->files = (char**)calloc((size_t)file_num, sizeof(char*));
      cdata->data = (char**)calloc((size_t)file_num, sizeof(char*));
      cdata->sizes = (int*)calloc((size_t)file_num, sizeof(int));
      if (!cdata->files || !cdata->data || !cdata->sizes) {
        free(cdata->files);
        free(cdata->data);
        free(cdata->sizes);
        free(cdata);
        free(customBuffers[s]);
        customBuffers[s] = nullptr;
        continue;
      }

      char *ptr = (char*)(raw + 40);
      char *model_info_str = nullptr;
      bool entryValid = true;
      for (int j = 0; j < file_num; j++) {
        cdata->files[j] = ptr;
        ptr += 32;
        int32_t offset = *(int32_t*)ptr;
        ptr += 4;
        int32_t sz = *(int32_t*)ptr;
        ptr += 4;
        if (offset < 0 || sz < 0 || (size_t)offset > fsize || (size_t)sz > fsize - (size_t)offset) {
          entryValid = false;
          break;
        }
        cdata->data[j] = (char*)(raw + offset);
        cdata->sizes[j] = sz;
        if (strncmp(cdata->files[j], "_MODEL_INFO_", 32) == 0 && sz > 0 && sz < 4096) {
          char *raw_info = cdata->data[j];
          int info_sz = cdata->sizes[j];
          while (info_sz > 0) {
            if (*raw_info == '#') {
              while (*raw_info != '\n' && info_sz > 1) { raw_info++; info_sz--; }
              raw_info++; info_sz--;
              continue;
            } else if (info_sz > 0) {
              char *parsedInfo = (char*)malloc((size_t)info_sz + 1);
              if (parsedInfo) {
                memcpy(parsedInfo, raw_info, (size_t)info_sz);
                if (parsedInfo[info_sz - 1] == '\n') parsedInfo[info_sz - 1] = '\0';
                parsedInfo[info_sz] = '\0';
                free(model_info_str);
                model_info_str = parsedInfo;
              }
              break;
            }
          }
        }
      }

      if (!entryValid) {
        free(model_info_str);
        free(cdata->files);
        free(cdata->data);
        free(cdata->sizes);
        free(cdata);
        free(customBuffers[s]);
        customBuffers[s] = nullptr;
        Serial.printf("[WakeNet] Bỏ qua custom model slot %d do offset/size không hợp lệ.\n", s);
        continue;
      }

      int oldNum = srmodels->num;
      int newNum = oldNum + 1;
      char **newNames = (char**)realloc(srmodels->model_name, sizeof(char*) * (size_t)newNum);
      if (newNames) srmodels->model_name = newNames;
      char **newInfos = (char**)realloc(srmodels->model_info, sizeof(char*) * (size_t)newNum);
      if (newInfos) srmodels->model_info = newInfos;
      srmodel_data_t **newData = (srmodel_data_t**)realloc(srmodels->model_data, sizeof(srmodel_data_t*) * (size_t)newNum);
      if (newData) srmodels->model_data = newData;

      char *keyDup = strdup(customSlots[s].key);
      char *infoEntry = model_info_str ? model_info_str : strdup(customSlots[s].key);
      if (!newNames || !newInfos || !newData || !keyDup || !infoEntry) {
        free(keyDup);
        free(infoEntry);
        free(cdata->files);
        free(cdata->data);
        free(cdata->sizes);
        free(cdata);
        free(customBuffers[s]);
        customBuffers[s] = nullptr;
        Serial.printf("[WakeNet] Thiếu RAM gắn custom model slot %d.\n", s);
        continue;
      }

      srmodels->num = newNum;
      srmodels->model_name[oldNum] = keyDup;
      srmodels->model_info[oldNum] = infoEntry;
      srmodels->model_data[oldNum] = cdata;

      Serial.printf("[WakeNet] Đã nạp Custom Hotword Slot %d: key='%s', name='%s', size=%u\n",
                    s, customSlots[s].key, customSlots[s].name, (unsigned)fsize);
    }
  }

  if (srmodels) {
    const char *modelKey = vbot_wakenet_get_model_key(currentModelId);
    char *wn_name = esp_srmodel_filter(srmodels, ESP_WN_PREFIX, modelKey);
    if (!wn_name) {
      Serial.printf("[WakeNet] Không tìm thấy model '%s' trong partition model.\n", modelKey);
      vbot_wakenet_deinit();
      return false;
    }
    if (wakenetHandle && modelData) {
      wakenetHandle->destroy(modelData);
      modelData = nullptr;
    }
    wakenetHandle = esp_wn_handle_from_name(wn_name);
    if (!wakenetHandle) {
      Serial.printf("[WakeNet] Không lấy được handle cho '%s'.\n", wn_name);
      vbot_wakenet_deinit();
      return false;
    }
    modelData = wakenetHandle->create(wn_name, DET_MODE_95);
    if (!modelData) {
      Serial.printf("[WakeNet] Khởi tạo model '%s' thất bại.\n", wn_name);
      vbot_wakenet_deinit();
      return false;
    }
    isRunning = true;
    vbot_aec_init();
    vbot_ns_init(1);
    vbot_agc_init(12);
    wakenetChunkSize = wakenetHandle->get_samp_chunksize(modelData);
    if (wakenetChunkSize <= 0) wakenetChunkSize = 512;
    Serial.printf("[WakeNet] Khởi tạo thành công model: %s (%s), chunk=%d samples\n",
                  modelKey, vbot_wakenet_get_model_name(currentModelId), wakenetChunkSize);
    return true;
  }
#endif

  isRunning = false;
  return false;
}

void vbot_wakenet_deinit() {
  WakeNetRecursiveLock lock;
  isRunning = false;
  vbot_aec_deinit();
  vbot_ns_deinit();
  vbot_agc_deinit();

#if HAVE_NATIVE_ESP_SR
  if (wakenetHandle && modelData) {
    wakenetHandle->destroy(modelData);
    modelData = nullptr;
    wakenetHandle = nullptr;
  }
  if (srmodels) {
    esp_srmodel_deinit(srmodels);
    srmodels = nullptr;
  }
  for (int s = 0; s < WAKENET_MAX_CUSTOM_MODELS; s++) {
    if (customBuffers[s]) {
      free(customBuffers[s]);
      customBuffers[s] = nullptr;
    }
  }
#endif
  Serial.println("[WakeNet] Đã dừng và giải phóng tài nguyên WakeNet.");
}

bool vbot_wakenet_set_model(WakeNetModelId modelId) {
  WakeNetRecursiveLock lock;
  if (modelId >= WAKENET_MAX_TOTAL_MODELS) return false;
  if (currentModelId == modelId && isRunning) return true;

  bool wasRunning = isRunning;
  if (wasRunning) vbot_wakenet_deinit();

  currentModelId = modelId;
  Serial.printf("[WakeNet] Chuyển đổi sang model: %s\n", vbot_wakenet_get_model_name(currentModelId));

  if (wasRunning) {
    return vbot_wakenet_init(currentModelId);
  }
  return true;
}

bool vbot_wakenet_is_running() {
  return isRunning;
}

bool vbot_wakenet_feed(const int16_t *samples, size_t sample_count) {
  if (!isRunning || !samples || sample_count == 0) return false;
  if (!wakenetMutex) return false;
  if (xSemaphoreTakeRecursive(wakenetMutex, 0) != pdTRUE) {
    return false;
  }

  bool detected = false;
#if HAVE_NATIVE_ESP_SR
  if (isRunning && wakenetHandle && modelData && wakenetChunkSize > 0 && sample_count >= (size_t)wakenetChunkSize) {
    for (size_t off = 0; off + (size_t)wakenetChunkSize <= sample_count; off += (size_t)wakenetChunkSize) {
      int res = wakenetHandle->detect(modelData, (int16_t*)(samples + off));
      if (res > 0) {
        Serial.printf("[WakeNet] Phát hiện từ khóa: %s (id=%d)!\n", vbot_wakenet_get_model_key(currentModelId), res);
        detected = true;
        break;
      }
    }
  }
#endif

  xSemaphoreGiveRecursive(wakenetMutex);
  return detected;
}

// ============================================================================
// Triển khai AEC (Acoustic Echo Cancellation) & Barge-in
// ============================================================================

bool vbot_aec_init() {
#if HAVE_NATIVE_ESP_SR
  if (!psramFound()) {
    Serial.println("[AEC] Cảnh báo: Cần PSRAM để chạy AEC.");
    return false;
  }
  ensure_aec_mutex();
  if (!aecMutex || !aecProcessMutex) return false;
  xSemaphoreTake(aecProcessMutex, portMAX_DELAY);
  xSemaphoreTake(aecMutex, portMAX_DELAY);
  if (aecHandle) {
    xSemaphoreGive(aecMutex);
    xSemaphoreGive(aecProcessMutex);
    return true;
  }

  if (!aecRefBuffer) {
    // Ưu tiên PSRAM cho bộ đệm tham chiếu 8KB (non-DMA) để dành Internal SRAM cho WiFi/TLS
    aecRefBuffer = (int16_t*)heap_caps_malloc(AEC_RING_BUFFER_SIZE * sizeof(int16_t), MALLOC_CAP_SPIRAM | MALLOC_CAP_8BIT);
    if (!aecRefBuffer) {
      aecRefBuffer = (int16_t*)heap_caps_malloc(AEC_RING_BUFFER_SIZE * sizeof(int16_t), MALLOC_CAP_INTERNAL | MALLOC_CAP_8BIT);
    }
    if (!aecRefBuffer) {
      xSemaphoreGive(aecMutex);
      xSemaphoreGive(aecProcessMutex);
      Serial.println("[AEC] Không đủ bộ nhớ cho bộ đệm tham chiếu AEC.");
      return false;
    }
    memset(aecRefBuffer, 0, AEC_RING_BUFFER_SIZE * sizeof(int16_t));
  }
  aecRefHead = 0;
  aecRefTail = 0;
  aecRefCount = 0;
  aecPlaybackActive = false;

  // Khởi tạo AEC pro: frame_length = 32ms (512 samples ở 16kHz), nch = 1 mic, mode = 5 (ESP32-S3 accelerated)
  aecHandle = aec_pro_create(32, 1, 5);
  if (!aecHandle) {
    if (aecRefBuffer) {
      free(aecRefBuffer);
      aecRefBuffer = nullptr;
    }
    xSemaphoreGive(aecMutex);
    xSemaphoreGive(aecProcessMutex);
    Serial.println("[AEC] Khởi tạo aec_pro_create thất bại.");
    return false;
  }
  aecInitialized = true;
  xSemaphoreGive(aecMutex);
  xSemaphoreGive(aecProcessMutex);
  Serial.println("[AEC] Khởi tạo Acoustic Echo Cancellation (AEC Mode 5 - ESP32S3) thành công!");
  return true;
#else
  return false;
#endif
}

void vbot_aec_deinit() {
#if HAVE_NATIVE_ESP_SR
  ensure_aec_mutex();
  if (aecProcessMutex) xSemaphoreTake(aecProcessMutex, portMAX_DELAY);
  if (aecMutex) xSemaphoreTake(aecMutex, portMAX_DELAY);
  aecInitialized = false;
  aecPlaybackActive = false;
  if (aecHandle) {
    aec_destroy(aecHandle);
    aecHandle = nullptr;
  }
  if (aecRefBuffer) {
    free(aecRefBuffer);
    aecRefBuffer = nullptr;
  }
  aecRefHead = 0;
  aecRefTail = 0;
  aecRefCount = 0;
  if (aecMutex) xSemaphoreGive(aecMutex);
  if (aecProcessMutex) xSemaphoreGive(aecProcessMutex);
  Serial.println("[AEC] Đã giải phóng tài nguyên AEC.");
#endif
}

bool vbot_aec_is_active() {
#if HAVE_NATIVE_ESP_SR
  return aecInitialized && (aecHandle != nullptr);
#else
  return false;
#endif
}

void vbot_aec_set_playback_active(bool active) {
#if HAVE_NATIVE_ESP_SR
  aecPlaybackActive = active;
  if (!active && aecMutex && xSemaphoreTake(aecMutex, pdMS_TO_TICKS(5)) == pdTRUE) {
    aecRefHead = 0;
    aecRefTail = 0;
    aecRefCount = 0;
    xSemaphoreGive(aecMutex);
  }
#endif
}

bool vbot_aec_get_playback_active() {
#if HAVE_NATIVE_ESP_SR
  return aecPlaybackActive;
#else
  return false;
#endif
}

void vbot_aec_feed_ref(const int16_t *samples, size_t sample_count) {
#if HAVE_NATIVE_ESP_SR
  if (!aecInitialized || !samples || sample_count == 0 || !aecMutex) return;
  if (xSemaphoreTake(aecMutex, pdMS_TO_TICKS(2)) != pdTRUE) return;
  // Kiểm tra lại bên trong mutex để tránh TOCTOU null-deref khi aec_deinit chạy đồng thời
  if (!aecInitialized || !aecRefBuffer) {
    xSemaphoreGive(aecMutex);
    return;
  }

  for (size_t i = 0; i < sample_count; i++) {
    aecRefBuffer[aecRefHead] = samples[i];
    aecRefHead = (aecRefHead + 1) % AEC_RING_BUFFER_SIZE;
    if (aecRefCount < AEC_RING_BUFFER_SIZE) {
      aecRefCount++;
    } else {
      aecRefTail = (aecRefTail + 1) % AEC_RING_BUFFER_SIZE;
    }
  }
  aecPlaybackActive = true;
  xSemaphoreGive(aecMutex);
#endif
}

void vbot_aec_process(const int16_t *mic_in, int16_t *clean_out) {
  if (!mic_in || !clean_out) return;
#if HAVE_NATIVE_ESP_SR
  if (!aecInitialized || !aecHandle || !aecPlaybackActive || !aecMutex || !aecProcessMutex) {
    memcpy(clean_out, mic_in, AEC_FRAME_SAMPLES * sizeof(int16_t));
    return;
  }

  static int16_t refFrame[AEC_FRAME_SAMPLES];
  bool haveRef = false;
  // Chỉ giữ aecMutex trong thời gian copy 512 mẫu (<30us) để không làm rớt feed_ref từ Core 1
  if (xSemaphoreTake(aecMutex, pdMS_TO_TICKS(2)) == pdTRUE) {
    if (aecInitialized && aecRefBuffer && aecRefCount >= AEC_FRAME_SAMPLES) {
      for (size_t i = 0; i < AEC_FRAME_SAMPLES; i++) {
        refFrame[i] = aecRefBuffer[aecRefTail];
        aecRefTail = (aecRefTail + 1) % AEC_RING_BUFFER_SIZE;
      }
      aecRefCount -= AEC_FRAME_SAMPLES;
      haveRef = true;
    }
    xSemaphoreGive(aecMutex);
  }

  bool processed = false;
  if (haveRef && xSemaphoreTake(aecProcessMutex, pdMS_TO_TICKS(5)) == pdTRUE) {
    if (aecInitialized && aecHandle) {
      aec_process(aecHandle, (int16_t*)mic_in, refFrame, clean_out);
      processed = true;
    }
    xSemaphoreGive(aecProcessMutex);
  }

  if (!processed) {
    memcpy(clean_out, mic_in, AEC_FRAME_SAMPLES * sizeof(int16_t));
  }
#else
  memcpy(clean_out, mic_in, 512 * sizeof(int16_t));
#endif
}

// ============================================================================
// Triển khai NS (Noise Suppression) & AGC (Auto Gain Control)
// ============================================================================

static ns_handle_t nsHandle = nullptr;
static bool nsInitialized = false;

static void *agcHandle = nullptr;
static bool agcInitialized = false;

// Hai FIFO tách biệt để đồng bộ khung 512 mẫu (AEC/Mic) và 160 mẫu (NS & AGC)
// mà KHÔNG xử lý lặp mẫu (luân phiên tự nhiên 3, 3, 3, 4 khối 160 mẫu mỗi khung 512 mẫu).
static constexpr size_t DSP_CHUNK_SIZE = 160; // 10ms ở 16kHz
static constexpr size_t DSP_IN_FIFO_CAP = 512 + DSP_CHUNK_SIZE;
static constexpr size_t DSP_OUT_FIFO_CAP = 512 + 4 * DSP_CHUNK_SIZE;
static int16_t dspInFifo[DSP_IN_FIFO_CAP] = {0};
static size_t dspInCount = 0;
static int16_t dspOutFifo[DSP_OUT_FIFO_CAP] = {0};
static size_t dspOutCount = 0;
static bool dspFifoInitialized = false;

static void resetDspFifos() {
  memset(dspInFifo, 0, sizeof(dspInFifo));
  memset(dspOutFifo, 0, sizeof(dspOutFifo));
  dspInCount = 0;
  dspOutCount = 0;
  dspFifoInitialized = false;
}

bool vbot_ns_init(int mode) {
#if HAVE_NATIVE_ESP_SR
  WakeNetRecursiveLock lock;
  if (nsHandle) return true;
  mode = constrain(mode, 0, 2);
  nsHandle = ns_pro_create(10, mode, 16000);
  if (!nsHandle) {
    Serial.println("[NS] Khởi tạo ns_pro_create thất bại.");
    return false;
  }
  nsInitialized = true;
  resetDspFifos();
  Serial.printf("[NS] Khởi tạo Noise Suppression (Chống ồn Mode %d) thành công!\n", mode);
  return true;
#else
  return false;
#endif
}

void vbot_ns_deinit() {
#if HAVE_NATIVE_ESP_SR
  WakeNetRecursiveLock lock;
  if (nsHandle) {
    ns_destroy(nsHandle);
    nsHandle = nullptr;
  }
  nsInitialized = false;
  resetDspFifos();
  Serial.println("[NS] Đã giải phóng tài nguyên NS.");
#endif
}

bool vbot_ns_is_active() {
  return nsInitialized && (nsHandle != nullptr);
}

bool vbot_agc_init(int target_gain_db) {
#if HAVE_NATIVE_ESP_SR
  WakeNetRecursiveLock lock;
  if (agcHandle) return true;
  target_gain_db = constrain(target_gain_db, 0, 30);
  agcHandle = esp_agc_open(3, 16000);
  if (!agcHandle) {
    Serial.println("[AGC] Khởi tạo esp_agc_open thất bại.");
    return false;
  }
  set_agc_config(agcHandle, target_gain_db, 1, 3);
  agcInitialized = true;
  resetDspFifos();
  Serial.printf("[AGC] Khởi tạo Auto Gain Control (Khuếch đại tự động %d dB) thành công!\n", target_gain_db);
  return true;
#else
  return false;
#endif
}

void vbot_agc_deinit() {
#if HAVE_NATIVE_ESP_SR
  WakeNetRecursiveLock lock;
  if (agcHandle) {
    esp_agc_close(agcHandle);
    agcHandle = nullptr;
  }
  agcInitialized = false;
  resetDspFifos();
  Serial.println("[AGC] Đã giải phóng tài nguyên AGC.");
#endif
}

bool vbot_agc_is_active() {
  return agcInitialized && (agcHandle != nullptr);
}

void vbot_audio_dsp_process(const int16_t *mic_in, int16_t *clean_out, size_t sample_count, bool enable_ns, bool enable_agc) {
  if (!mic_in || !clean_out || sample_count == 0) return;

  if (sample_count != 512) {
    memcpy(clean_out, mic_in, sample_count * sizeof(int16_t));
    return;
  }

  // Bước 1: Chạy lọc hồi tiếp âm thanh loa (AEC)
  vbot_aec_process(mic_in, clean_out);

  if ((!enable_ns || !nsHandle) && (!enable_agc || !agcHandle)) {
    return;
  }

  if (!wakenetMutex || xSemaphoreTakeRecursive(wakenetMutex, 0) != pdTRUE) {
    return;
  }

  if ((!enable_ns || !nsHandle) && (!enable_agc || !agcHandle)) {
    xSemaphoreGiveRecursive(wakenetMutex);
    return;
  }

  // Prefill đúng 160 mẫu 0 (10ms) vào outFifo lần đầu để outFifo luôn có >= 512 mẫu sau mỗi khung 512 mẫu vào
  if (!dspFifoInitialized) {
    dspInCount = 0;
    memset(dspOutFifo, 0, DSP_CHUNK_SIZE * sizeof(int16_t));
    dspOutCount = DSP_CHUNK_SIZE;
    dspFifoInitialized = true;
  }

  if (dspInCount + sample_count > DSP_IN_FIFO_CAP) {
    dspInCount = 0;
  }
  memcpy(&dspInFifo[dspInCount], clean_out, sample_count * sizeof(int16_t));
  dspInCount += sample_count;

  static int16_t workChunk[DSP_CHUNK_SIZE];
  static int16_t tmpChunk[DSP_CHUNK_SIZE];
  size_t consumedIn = 0;
  while (dspInCount - consumedIn >= DSP_CHUNK_SIZE) {
    memcpy(workChunk, &dspInFifo[consumedIn], DSP_CHUNK_SIZE * sizeof(int16_t));
    consumedIn += DSP_CHUNK_SIZE;

    if (enable_ns && nsHandle) {
      ns_process(nsHandle, workChunk, tmpChunk);
      memcpy(workChunk, tmpChunk, DSP_CHUNK_SIZE * sizeof(int16_t));
    }
    if (enable_agc && agcHandle) {
      esp_agc_process(agcHandle, workChunk, tmpChunk, DSP_CHUNK_SIZE, 16000);
      memcpy(workChunk, tmpChunk, DSP_CHUNK_SIZE * sizeof(int16_t));
    }
    if (dspOutCount + DSP_CHUNK_SIZE <= DSP_OUT_FIFO_CAP) {
      memcpy(&dspOutFifo[dspOutCount], workChunk, DSP_CHUNK_SIZE * sizeof(int16_t));
      dspOutCount += DSP_CHUNK_SIZE;
    }
  }

  if (consumedIn > 0) {
    size_t remIn = dspInCount - consumedIn;
    if (remIn > 0) {
      memmove(dspInFifo, &dspInFifo[consumedIn], remIn * sizeof(int16_t));
    }
    dspInCount = remIn;
  }

  if (dspOutCount >= sample_count) {
    memcpy(clean_out, dspOutFifo, sample_count * sizeof(int16_t));
    size_t remOut = dspOutCount - sample_count;
    if (remOut > 0) {
      memmove(dspOutFifo, &dspOutFifo[sample_count], remOut * sizeof(int16_t));
    }
    dspOutCount = remOut;
  }

  xSemaphoreGiveRecursive(wakenetMutex);
}

bool vbot_wakenet_add_custom_model(const char *tempFilePath, const char *displayName, String &errOut) {
  if (!LittleFS.exists(tempFilePath)) {
    errOut = "Không tìm thấy tệp tạm tải lên.";
    return false;
  }
  File f = LittleFS.open(tempFilePath, "r");
  if (!f) {
    errOut = "Không thể đọc tệp tạm.";
    return false;
  }
  size_t fsize = f.size();
  if (fsize < 1000 || fsize > 2000000) {
    f.close();
    errOut = "Kích thước tệp không hợp lệ (phải từ 1KB đến 2MB).";
    return false;
  }

  uint8_t hdr[160];
  if (f.read(hdr, sizeof(hdr)) < sizeof(hdr)) {
    f.close();
    errOut = "Tệp quá ngắn, không đúng định dạng WakeNet binary.";
    return false;
  }
  f.close();

  int32_t model_num = *(int32_t*)(hdr);
  if (model_num < 1 || model_num > 10) {
    errOut = "Header không hợp lệ: model_num không đúng.";
    return false;
  }

  char mname[33] = {0};
  memcpy(mname, hdr + 4, 32);
  mname[32] = '\0';
  if (strlen(mname) < 2 || !strstr(mname, "wn")) {
    errOut = "Tên model trong file không đúng quy chuẩn WakeNet (phải bắt đầu bằng 'wn').";
    return false;
  }

  int32_t file_num = *(int32_t*)(hdr + 36);
  if (file_num < 2 || file_num > 10 || (size_t)(40 + file_num * 40) > fsize) {
    errOut = "Số lượng file con trong model không hợp lệ.";
    return false;
  }

  int freeSlot = -1;
  {
    WakeNetRecursiveLock lock;
    for (int s = 0; s < WAKENET_MAX_CUSTOM_MODELS; s++) {
      if (!customSlots[s].active) {
        freeSlot = s;
        break;
      }
    }
  }

  if (freeSlot == -1) {
    errOut = "Đã đạt giới hạn tối đa 5 hotword tùy chỉnh. Vui lòng xóa bớt trước khi thêm mới.";
    return false;
  }

  char targetPath[32];
  snprintf(targetPath, sizeof(targetPath), "/models/custom_%d.bin", freeSlot);

  if (LittleFS.exists(targetPath)) {
    LittleFS.remove(targetPath);
  }

  // Thực hiện đổi tên/copy LittleFS bên ngoài wakenetMutex để không khóa luồng mic/DSP
  if (!LittleFS.rename(tempFilePath, targetPath)) {
    File src = LittleFS.open(tempFilePath, "r");
    File dst = LittleFS.open(targetPath, "w");
    if (!src || !dst) {
      if (src) src.close();
      if (dst) dst.close();
      errOut = "Không thể ghi tệp vào LittleFS.";
      return false;
    }
    uint8_t buf[512];
    bool copyOk = true;
    while (src.available()) {
      size_t n = src.read(buf, sizeof(buf));
      if (n == 0) {
        copyOk = false;
        break;
      }
      if (dst.write(buf, n) != n) {
        copyOk = false;
        break;
      }
    }
    src.close();
    dst.close();
    LittleFS.remove(tempFilePath);
    if (!copyOk) {
      LittleFS.remove(targetPath);
      errOut = "Lỗi ghi tệp hotword vào LittleFS (có thể đã đầy bộ nhớ).";
      return false;
    }
  }

  WakeNetRecursiveLock lock;
  customSlots[freeSlot].active = true;
  customSlots[freeSlot].slot = (uint8_t)freeSlot;
  strlcpy(customSlots[freeSlot].key, mname, sizeof(customSlots[freeSlot].key));
  customSlots[freeSlot].size = fsize;
  strlcpy(customSlots[freeSlot].filename, targetPath, sizeof(customSlots[freeSlot].filename));

  if (displayName && strlen(displayName) > 0) {
    snprintf(customSlots[freeSlot].name, sizeof(customSlots[freeSlot].name), "%s (%s)", displayName, mname);
  } else {
    snprintf(customSlots[freeSlot].name, sizeof(customSlots[freeSlot].name), "Hotword [%s]", mname);
  }

  save_custom_models_json();

  if (isRunning) {
    vbot_wakenet_deinit();
    vbot_wakenet_init(currentModelId);
  }

  return true;
}

bool vbot_wakenet_delete_custom_model(uint8_t slot, String &errOut) {
  WakeNetRecursiveLock lock;
  if (slot >= WAKENET_MAX_CUSTOM_MODELS) {
    errOut = "Slot hotword tùy chỉnh không hợp lệ (chỉ được phép xóa slot 0-4).";
    return false;
  }
  if (!customSlots[slot].active) {
    errOut = "Slot này không tồn tại hoặc đã được xóa trước đó.";
    return false;
  }

  if (LittleFS.exists(customSlots[slot].filename)) {
    LittleFS.remove(customSlots[slot].filename);
  }

  customSlots[slot].active = false;
  customSlots[slot].key[0] = '\0';
  customSlots[slot].name[0] = '\0';
  customSlots[slot].filename[0] = '\0';
  customSlots[slot].size = 0;

  save_custom_models_json();

  WakeNetModelId deletedModelId = (WakeNetModelId)(WAKENET_DEFAULT_MODEL_COUNT + slot);
  if (currentModelId == deletedModelId) {
    currentModelId = WAKENET_MODEL_HILILI_TTS;
  }

  if (isRunning) {
    vbot_wakenet_deinit();
    vbot_wakenet_init(currentModelId);
  }

  return true;
}

#else // !VBOT_WAKENET_SUPPORTED

#if !VBOT_ENABLE_MICROWAKEWORD
bool vbot_wakenet_is_supported() { return false; }
bool vbot_wakenet_init(WakeNetModelId) { return false; }
void vbot_wakenet_deinit() {}
bool vbot_wakenet_set_model(WakeNetModelId) { return false; }
WakeNetModelId vbot_wakenet_get_model() { return WAKENET_MODEL_HILILI_TTS; }
const char* vbot_wakenet_get_model_key(WakeNetModelId id) {
  if (id < WAKENET_DEFAULT_MODEL_COUNT) {
    return DEFAULT_MODEL_METADATA[id].key;
  }
  return DEFAULT_MODEL_METADATA[WAKENET_MODEL_HILILI_TTS].key;
}
const char* vbot_wakenet_get_model_name(WakeNetModelId id) {
  if (id < WAKENET_DEFAULT_MODEL_COUNT) {
    return DEFAULT_MODEL_METADATA[id].displayName;
  }
  return DEFAULT_MODEL_METADATA[WAKENET_MODEL_HILILI_TTS].displayName;
}
bool vbot_wakenet_is_custom(uint8_t) { return false; }
void vbot_wakenet_init_custom_storage() {}
int vbot_wakenet_get_custom_count() { return 0; }
bool vbot_wakenet_get_custom_slot(uint8_t, WakeNetCustomSlot&) { return false; }
bool vbot_wakenet_add_custom_model(const char*, const char*, String &errOut) {
  errOut = "Phần cứng không hỗ trợ WakeNet.";
  return false;
}
bool vbot_wakenet_delete_custom_model(uint8_t, String &errOut) {
  errOut = "Phần cứng không hỗ trợ WakeNet.";
  return false;
}
bool vbot_wakenet_feed(const int16_t*, size_t) { return false; }
bool vbot_wakenet_is_running() { return false; }
#endif

// ============================================================================
// AEC / NS / AGC Stubs cho cấu hình không bật WakeNet
// ============================================================================
bool vbot_aec_init() { return false; }
void vbot_aec_deinit() {}
bool vbot_aec_is_active() { return false; }
void vbot_aec_set_playback_active(bool) {}
bool vbot_aec_get_playback_active() { return false; }
void vbot_aec_feed_ref(const int16_t*, size_t) {}
void vbot_aec_process(const int16_t *mic_in, int16_t *clean_out) {
  if (mic_in && clean_out) {
    memcpy(clean_out, mic_in, 512 * sizeof(int16_t));
  }
}
bool vbot_ns_init(int) { return false; }
void vbot_ns_deinit() {}
bool vbot_ns_is_active() { return false; }
bool vbot_agc_init(int) { return false; }
void vbot_agc_deinit() {}
bool vbot_agc_is_active() { return false; }
void vbot_audio_dsp_process(const int16_t *mic_in, int16_t *clean_out, size_t sample_count, bool, bool) {
  if (mic_in && clean_out && sample_count > 0) {
    memcpy(clean_out, mic_in, sample_count * sizeof(int16_t));
  }
}

#endif
