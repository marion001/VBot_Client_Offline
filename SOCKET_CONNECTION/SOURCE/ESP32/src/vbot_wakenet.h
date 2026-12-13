//Code By: Vũ Tuyển
//Designed by: BootstrapMade
//GitHub VBot: https://github.com/marion001/VBot_Offline.git
//Facebook Group: https://www.facebook.com/groups/1148385343358824
//Facebook: https://www.facebook.com/TWFyaW9uMDAx
//Email: VBot.Assistant@gmail.com


#pragma once

#include <Arduino.h>

#if defined(VBOT_ENABLE_WAKENET) && VBOT_ENABLE_WAKENET
#define VBOT_WAKENET_SUPPORTED 1
#else
#define VBOT_WAKENET_SUPPORTED 0
#endif

#if VBOT_WAKENET_SUPPORTED && VBOT_ENABLE_MICROWAKEWORD
#error "Select either ESP-SR WakeNet or microWakeWord"
#endif

#if VBOT_ENABLE_MICROWAKEWORD
#define WAKENET_DEFAULT_MODEL_COUNT 7
#else
#define WAKENET_DEFAULT_MODEL_COUNT 4
#endif

enum WakeNetModelId : uint8_t {
  WAKENET_MODEL_HILILI_TTS = 0, // Mặc định (wn9_hilili_tts / e_cu)
  WAKENET_MODEL_ALEXA      = 1,
  WAKENET_MODEL_SOPHIA_TTS = 2,
  WAKENET_MODEL_JARVIS_TTS = 3,
  WAKENET_MODEL_CUSTOM_0   = WAKENET_DEFAULT_MODEL_COUNT + 0, // Tùy chỉnh slot 0
  WAKENET_MODEL_CUSTOM_1   = WAKENET_DEFAULT_MODEL_COUNT + 1, // Tùy chỉnh slot 1
  WAKENET_MODEL_CUSTOM_2   = WAKENET_DEFAULT_MODEL_COUNT + 2, // Tùy chỉnh slot 2
  WAKENET_MODEL_CUSTOM_3   = WAKENET_DEFAULT_MODEL_COUNT + 3, // Tùy chỉnh slot 3
  WAKENET_MODEL_CUSTOM_4   = WAKENET_DEFAULT_MODEL_COUNT + 4  // Tùy chỉnh slot 4
};

#if VBOT_ENABLE_MICROWAKEWORD
void vbot_microwakeword_reset();
const char *vbot_microwakeword_builtin_filename(WakeNetModelId id);
struct MicroWakeWordSensitivity {
  float cutoff;
  uint8_t window;
};
bool vbot_microwakeword_get_sensitivity(uint8_t id, MicroWakeWordSensitivity &effective,
                                      MicroWakeWordSensitivity &defaults);
bool vbot_microwakeword_set_sensitivity(uint8_t id, const MicroWakeWordSensitivity *settings);
void vbot_microwakeword_set_nvs_locker(void (*lockFn)(), void (*unlockFn)());
#endif
#define WAKENET_MAX_CUSTOM_MODELS 5
#define WAKENET_MAX_TOTAL_MODELS (WAKENET_DEFAULT_MODEL_COUNT + WAKENET_MAX_CUSTOM_MODELS)
#define WAKENET_MODEL_COUNT WAKENET_MAX_TOTAL_MODELS

struct WakeNetCustomSlot {
  bool active = false;
  uint8_t slot = 0;       // 0 đến 4
  char key[32] = "";      // Mã nhận diện model bên trong file .bin
  char name[64] = "";     // Tên hiển thị người dùng đặt trên WebUI
  char filename[32] = ""; // Đường dẫn file lưu trữ trên LittleFS
#if VBOT_ENABLE_MICROWAKEWORD
  char modelFilename[128] = "";
#endif
  uint32_t size = 0;      // Dung lượng file (bytes)
};

// Kiểm tra xem phần cứng hiện tại có hỗ trợ WakeNet không (ESP32-S3 + PSRAM)
bool vbot_wakenet_is_supported();

// Khởi tạo WakeNet engine
bool vbot_wakenet_init(WakeNetModelId initialModel = WAKENET_MODEL_HILILI_TTS);

// Dừng và giải phóng tài nguyên WakeNet
void vbot_wakenet_deinit();

// Chuyển đổi mô hình / từ khóa WakeNet
bool vbot_wakenet_set_model(WakeNetModelId modelId);

// Lấy ID mô hình hiện tại
WakeNetModelId vbot_wakenet_get_model();

// Kiểm tra xem ID có phải là mô hình tùy chỉnh không
bool vbot_wakenet_is_custom(uint8_t modelIdx);

// Lấy tên định danh mô hình (vd: wn9_hilili_tts hoặc custom key)
const char* vbot_wakenet_get_model_key(WakeNetModelId modelId);

// Lấy tên hiển thị thân thiện trên WebUI (vd: "Hi Lily (wn9_hilili_tts)" hoặc "[Tùy chỉnh] ...")
const char* vbot_wakenet_get_model_name(WakeNetModelId modelId);

// Quản lý các mô hình tùy chỉnh người dùng tải lên (tối đa 5 slot)
void vbot_wakenet_init_custom_storage();
int vbot_wakenet_get_custom_count();
bool vbot_wakenet_get_custom_slot(uint8_t slot, WakeNetCustomSlot &out);
bool vbot_wakenet_add_custom_model(const char *tempFilePath, const char *displayName, String &errOut);
bool vbot_wakenet_delete_custom_model(uint8_t slot, String &errOut);

// Nạp các mẫu PCM 16kHz 16-bit Mono vào WakeNet để phân tích
// Trả về true nếu phát hiện từ khóa đánh thức!
bool vbot_wakenet_feed(const int16_t *samples, size_t sample_count);

// Kiểm tra trạng thái đang chạy
bool vbot_wakenet_is_running();

// ============================================================================
// AEC (Acoustic Echo Cancellation) & Barge-in cho ESP32-S3
// ============================================================================
// Khởi tạo thuật toán AEC
bool vbot_aec_init();

// Giải phóng tài nguyên AEC
void vbot_aec_deinit();

// Kiểm tra xem AEC có đang hoạt động không
bool vbot_aec_is_active();

// Đánh dấu trạng thái đang phát âm thanh ra loa (để bật/tắt luồng lọc AEC)
void vbot_aec_set_playback_active(bool active);
bool vbot_aec_get_playback_active();

// Nạp mẫu âm thanh tham chiếu từ Loa (DAC) vào bộ đệm hồi tiếp của AEC
void vbot_aec_feed_ref(const int16_t *samples, size_t sample_count);

// Xử lý lọc tiếng vọng: đưa 512 mẫu mic vào, nhận 512 mẫu sạch tiếng loa ra
void vbot_aec_process(const int16_t *mic_in, int16_t *clean_out);

// ============================================================================
// NS (Noise Suppression) & AGC (Auto Gain Control) cho ESP32-S3
// ============================================================================
bool vbot_ns_init(int mode = 1); // 0: Nhẹ, 1: Trung bình, 2: Mạnh
void vbot_ns_deinit();
bool vbot_ns_is_active();

bool vbot_agc_init(int target_gain_db = 12);
void vbot_agc_deinit();
bool vbot_agc_is_active();

// Chuỗi xử lý âm thanh số kết hợp toàn diện: AEC -> NS -> AGC
void vbot_audio_dsp_process(const int16_t *mic_in, int16_t *clean_out, size_t sample_count, bool enable_ns = true, bool enable_agc = true);
