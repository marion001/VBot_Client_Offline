/*
Code By: Vũ Tuyển
GitHub VBot: https://github.com/marion001/VBot_Offline.git
Facebook Group: https://www.facebook.com/groups/1148385343358824
Facebook: https://www.facebook.com/TWFyaW9uMDAx
Mail: VBot.Assistant@gmail.com
*/
const st=document.getElementById('ajaxStatus');
const msg=document.getElementById('ajaxMessage');
const modalMsg=document.getElementById('modalMessage');
let state=null;
let bootInProgress=false;

const modes=[
  ['main_processing','Luồng chính Máy chủ VBot xử lý'],
  ['chatbot','Luồng chatbot xử lý'],
  ['stt_to_tts','Chỉ chuyển đổi âm thanh sang văn bản text']
];
const startupModes=[
  ['vbot_server','Kết nối tới máy chủ VBot'],
  ['standalone','Không sử dụng']
];
const inputModes=[
  ['button','Nút nhấn thường'],
  ['rotary','Nút nhấn dạng xoay (Rotary Encoder)']
];
const buttonActiveLevels=[
  ['low','Chạm Mức Thấp (GPIO chạm GND)'],
  ['high','Chạm Mức Cao (GPIO chạm 3.3V)']
];
const wakeActions=[
  ['none','Không làm gì / Mặc định'],
  ['stop_audio','Dừng phát âm thanh'],
  ['restart','Khởi động lại ESP'],
  ['clean_all','Đặt lại dữ liệu cấu hình Config và WiFi'],
  ['reset_nvs','Đặt lại cấu hình Config'],
  ['toggle_mic','Bật / Tắt Mic'],
  ['reset_wifi','Đặt lại cấu hình WiFi']
];
const ledEffects=['LED_SPEAK','LED_THINK','LED_LOADING','LED_MUTE','LED_ERROR','LED_SOCKET_ERROR','LED_STARTUP','LED_PAUSE','LED_VOLUME','LED_OFF'];

function esc(x){return String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function setBusy(v,t){st.classList.toggle('busy',v);if(t!==undefined)msg.innerHTML=t;}
function showModal(t){
  modalMsg.innerHTML=esc(t);
  modalMsg.hidden=false;
}
function showModalHtml(h){
  modalMsg.innerHTML=h;
  modalMsg.hidden=false;
}
function section(t){return `<tr><th colspan="2" class="table-light text-center text-danger">${esc(t)}</th></tr>`;}
function tableBlock(t,rows,extra='table-striped table-hover'){return `<table class="table table-bordered ${extra} align-middle bg-white shadow-sm mb-3">${section(t)}${rows.join('')}</table>`;}
function input(n,l,v,type='text',extra='',placeholder='',desc=''){const b=n==='path'?'border-danger':'border-success';const ph=placeholder?`placeholder="${esc(placeholder)}"`:'';const d=desc?`<div class="text-danger small mt-1">${esc(desc)}</div>`:'';return `<tr><td>${esc(l)}${d}</td><td><input class="form-control ${b}" name="${n}" type="${type}" value="${esc(v)}" ${ph} ${extra}></td></tr>`;}
function note(t){return `<tr><td></td><td><small class="text-danger">${esc(t)}</small></td></tr>`;}
function check(n,l,v,desc=''){const d=desc?`<div class="text-danger small mt-1">${desc.includes('<')?desc:esc(desc)}</div>`:'';return `<tr><td>${esc(l)}${d}</td><td><div class="form-check form-switch"><input class="form-check-input" name="${n}" type="checkbox" value="1" ${v?'checked':''}></div></td></tr>`;}
function select(n,l,opts,val,desc=''){const d=desc?`<div class="text-danger small mt-1">${esc(desc)}</div>`:'';return `<tr><td>${esc(l)}${d}</td><td><select class="form-select border-success" name="${n}">${opts.map(o=>`<option value="${esc(o[0])}" ${String(o[0])===String(val)?'selected':''} ${o[2]?'disabled':''}>${esc(o[1])}</option>`).join('')}</select></td></tr>`;}
function color(n,l,v,desc=''){const d=desc?`<div class="text-danger small mt-1">${esc(desc)}</div>`:'';return `<tr><td>${esc(l)}${d}</td><td><div class="color-row"><input class="form-control form-control-color border-success" name="${n}_picker" type="color" value="${esc(v)}" data-sync="${n}"><input class="form-control border-success" name="${n}" type="text" value="${esc(v)}" maxlength="7" pattern="#[0-9A-Fa-f]{6}"></div></td></tr>`;}
function fmtUptime(ms){let s=Math.floor(ms/1000),d=Math.floor(s/86400);s%=86400;let h=Math.floor(s/3600);s%=3600;let m=Math.floor(s/60);s%=60;return `${d?d+' ngày ':''}${h} giờ ${m} phút ${s} giây`;}
function fmtBytes(b){return `${b} bytes (${(b/1024).toFixed(1)} KB / ${(b/1048576).toFixed(2)} MB)`;}
function actionUrl(path){return new URL(path, location.href).href;}

function loadServerAssets(host){
  if(!host)return;
  const icon=document.createElement('link');icon.rel='icon';icon.href=`http://${host}/assets/img/favicon.png`;document.head.appendChild(icon);
}

function renderStatus(){
  const s=state.status;
  const hasMetric=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
  const firmwareMetricsReady=hasMetric(s.flash_size)&&hasMetric(s.sketch_size);
  const littleFsMetricsReady=hasMetric(s.littlefs_total)&&typeof s.littlefs_used==='number';
  const gpioStatusKnown=typeof s.hardware_gpio_valid==='boolean';
  const taskRows=Object.entries(s.tasks||{}).map(([name,task])=>`<tr><td>Task ${esc(name)}</td><td>Stack cấu hình: ${esc(task.stack_configured||0)}; high-water còn lại: ${esc(task.stack_high_water||0)}</td></tr>`).join('');
  const flashPct=s.flash_size?Math.min(100,Math.round((s.sketch_size||0)*100/s.flash_size)):0;
  const fsPct=s.littlefs_total?Math.min(100,Math.round((s.littlefs_used||0)*100/s.littlefs_total)):0;
  const heapPct=Math.min(100,Math.round((s.free_heap||0)*100/(200*1024)));
  const card=(label,value,meta,ok)=>`<div class="status-card ${ok===true?'ok':ok===false?'bad':''}"><div class="status-label">${esc(label)}</div><div class="status-value"><span class="dot"></span>${esc(value)}</div><div class="status-meta">${esc(meta||'')}</div></div>`;
  const resource=(label,value,pct,warnHigh=true)=>`<div class="resource-card"><div class="resource-head"><strong>${esc(label)}</strong><span>${esc(value)}</span></div><div class="progress"><div class="progress-bar ${warnHigh&&pct>85?'warn':''}" style="width:${pct}%"></div></div></div>`;
  document.title=`${s.client_name} - VBot Client`;
  document.getElementById('pageTitle').textContent=s.client_name;
  const mqttOk=!s.mqtt_enabled||s.mqtt_connected;
  document.getElementById('statusMount').innerHTML=`
    <div class="dashboard-grid">
      ${card('WiFi',s.wifi_connected?'Đã kết nối':'Mất kết nối',s.wifi_connected?`${s.wifi_ssid||'-'} · ${s.rssi} dBm`:'Chưa có mạng',s.wifi_connected)}
      ${card('WebSocket',s.websocket_connected?'Đã kết nối':'Mất kết nối',s.startup_mode==='standalone'?'Chế độ độc lập':s.socket,s.websocket_connected||s.startup_mode==='standalone')}
      ${card('MQTT',s.mqtt_enabled?(s.mqtt_connected?'Đã kết nối':'Mất kết nối'):'Đang tắt',s.mqtt_enabled?'MQTT Broker':'Không sử dụng',mqttOk)}
      ${card('GPIO',gpioStatusKnown?(s.hardware_gpio_valid?'Hợp lệ':'Safe mode'):'Chưa có dữ liệu',gpioStatusKnown?(s.hardware_gpio_valid?'Phần cứng sẵn sàng':'Cần sửa cấu hình'):'Cần nạp firmware cùng phiên bản WebUI',gpioStatusKnown?s.hardware_gpio_valid:null)}
    </div>
    <div class="resource-grid">
      ${resource('Firmware',firmwareMetricsReady?`${(s.sketch_size/1048576).toFixed(2)} / ${(s.flash_size/1048576).toFixed(1)} MB`:'Chưa có dữ liệu',firmwareMetricsReady?flashPct:0)}
      ${resource('LittleFS',littleFsMetricsReady?`${(s.littlefs_used/1024).toFixed(0)} / ${(s.littlefs_total/1024).toFixed(0)} KB`:'Chưa có dữ liệu',littleFsMetricsReady?fsPct:0)}
      ${resource('Heap còn trống',`${((s.free_heap||0)/1024).toFixed(1)} KB`,heapPct,false)}
    </div>
    ${!firmwareMetricsReady||!littleFsMetricsReady||!gpioStatusKnown?'<div class="alert alert-warning gpio-alert"><strong>Firmware và WebUI không đồng bộ.</strong> Hãy nạp firmware.bin và littlefs.bin được tạo từ cùng một lần build.</div>':''}
    ${s.hardware_gpio_errors?`<div class="alert alert-danger gpio-alert"><strong>Lỗi cấu hình GPIO</strong>\n${esc(s.hardware_gpio_errors)}</div>`:''}
    <details class="detail-card"><summary>Thông tin thiết bị và trạng thái task</summary><div class="detail-body"><table class="table table-sm table-bordered mb-0">
      <tr><td>Thiết bị</td><td>${esc(s.chip_model)} rev ${esc(s.chip_revision)} · ${esc(s.chip_cores)} cores · ${esc(s.chip_target)}</td></tr>
      <tr><td>Xung nhịp CPU & Nhiệt độ</td><td><span class="badge bg-primary">${s.cpu_freq_mhz || 240} MHz</span> · <span class="badge ${s.cpu_temp_c > 65 ? 'bg-danger' : (s.cpu_temp_c > 50 ? 'bg-warning text-dark' : 'bg-success')}"><i class="bi bi-thermometer-half"></i> ${s.cpu_temp_c ? s.cpu_temp_c + ' °C' : 'N/A'}</span></td></tr>
      <tr><td>Firmware</td><td>${esc(s.version)}</td></tr><tr><td>Địa chỉ IP</td><td>${esc(s.ip)}</td></tr>
      <tr><td>Chế độ khởi chạy</td><td>${esc(s.startup_mode==='standalone'?'Độc lập':'Kết nối máy chủ VBot')}</td></tr>
      <tr><td>Uptime</td><td>${fmtUptime(s.uptime_ms)}</td></tr>
      <tr><td>Lý do khởi động</td><td><code>${esc(s.reset_reason || 'N/A')}</code></td></tr>
      <tr><td>Min free heap / Khối lớn nhất</td><td>${fmtBytes(s.min_free_heap)} / ${s.largest_free_heap ? fmtBytes(s.largest_free_heap) : 'N/A'}</td></tr>
      ${s.psram_active ? `<tr><td>PSRAM còn trống</td><td>${s.psram_free ? fmtBytes(s.psram_free) : 'N/A'} / ${Number(s.psram_capacity_mb || 0).toFixed(1)} MB</td></tr>` : ''}${taskRows}
    </table>
    <div class="mt-3 pt-2 border-top">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <strong>Chẩn đoán Crash / Coredump (tối đa 10 lần sự cố gần nhất)</strong>
        <div class="d-flex gap-2">
          <button type="button" class="btn btn-sm btn-outline-primary" onclick="window.loadCrashHistory()">Kiểm tra Crash / Coredump</button>
          <button type="button" class="btn btn-sm btn-outline-danger" onclick="window.eraseCrashHistory()">Xóa Coredump &amp; lịch sử</button>
        </div>
      </div>
      <div id="crashDiagBox" class="small text-muted">Bấm "Kiểm tra Crash / Coredump" để đọc bản ghi Flash Coredump và lịch sử khởi động bất thường.</div>
    </div>
    </div></details>`;
}

function renderConfig(){
  const c=state.config;
  const gpioDefaults={mbclk:5,mws:4,mdin:6,dbclk:15,dlrc:16,ddout:7,pled:48,bmic:41,bup:40,bdn:39,bwake:42,rclk:41,rdt:40,rsw:42,btsl_bclk:14,btsl_ws:21,btsl_din:47,btsl_tx:1,btsl_rx:2};
  const h=[];
  h.push(tableBlock('Cấu Hình Máy Chủ Socket VBot',[
    select('startupmode','Chế độ khởi chạy',startupModes,c.client.startup_mode||'vbot_server','Không sử dụng: ESP32 không khởi tạo Mic và không kết nối WebSocket; WebUI, MQTT, mDNS, phát âm thanh, nút nhấn, LED và OTA vẫn hoạt động.'),
    input('cname','Tên Client',c.client.name,'text','maxlength="32"','VBot Client Socket'),
    input('croom','Phòng đặt loa',c.client.room||'','text','maxlength="40"','Ví dụ Phòng Ngủ','Để trống để dùng phòng mặc định của máy chủ VBot. Ưu tiên phòng nêu trong câu lệnh.'),
    input('host','Máy chủ socket',c.server.host,'text','','192.168.1.10'),
    input('port','Địa chỉ port Socket',c.server.port,'number','','5003'),
    input('apiport','Địa chỉ port API',c.server.api_port||5002,'number','','5002'),
    input('path','Socket path (Mặc định: /)',c.server.path,'text','','/'),
    input('sapi','URL API stream audio_proxy',c.server.stream_api_url||'','url','','http://ip_VBot_Server:5002/audio_proxy?url=','ESP32 có thể phát HTTPS trực tiếp, nhưng audio_proxy nội bộ giúp xử lý redirect, định dạng và kết nối ổn định hơn.'),
    check('usesapi','Sử dụng URL API stream đã nhập',c.server.use_custom_stream_api_url),
    check('sfbapi','Nếu URL stream lỗi thì dùng API máy chủ đang kết nối',c.server.fallback_stream_api_to_server),
    select('mode','Chế độ làm việc',modes,c.client.working_mode)
  ]));
  const hasPsram = Boolean(c.audio.psram_active ?? state.status?.psram_active ?? c.audio.wakenet_supported);
  const wnSupported = Boolean(c.audio.wakenet_supported);
  const localEngine = c.audio.local_hotword_engine || 'WakeNet';
  const isMicroWakeWord = localEngine === 'microWakeWord v2';
  const wnOptionText = wnSupported
    ? `${localEngine} (trên thiết bị${isMicroWakeWord ? ' ESP32-S3' : ''})`
    : (hasPsram ? `${localEngine} (cần firmware hỗ trợ)` : `${localEngine} (cần PSRAM)`);
  const hotwordModes = [
    ['server', 'Sử Dụng Hotword Ở Máy Chủ VBot'],
    ['wakenet', wnOptionText, !wnSupported],
    ['none', 'Không Sử Dụng']
  ];
  let currentHotwordMode = c.audio.hotword_mode || (c.audio.wakenet_enabled ? 'wakenet' : (c.audio.hotword_stream_enabled ? 'server' : 'none'));
  if (!wnSupported && currentHotwordMode === 'wakenet') {
    currentHotwordMode = c.audio.hotword_stream_enabled ? 'server' : 'none';
  }
  const models = c.audio.wakenet_models?.length ? c.audio.wakenet_models : (isMicroWakeWord ? [] : [
    { id: 0, name: 'Hi Lily', key: 'wn9_hilili_tts' },
    { id: 1, name: 'Alexa', key: 'wn9_alexa' },
    { id: 2, name: 'Sophia', key: 'wn9_sophia_tts' },
    { id: 3, name: 'Jarvis', key: 'wn9_jarvis_tts' }
  ]);
  const hotwordLabel = model => {
    const filename = model.filename || (isMicroWakeWord && !model.is_custom && model.key ? `${model.key}.tflite` : '');
    return filename && filename !== model.name ? `${model.name} (${filename})` : model.name;
  };
  const wakenetModels = models.map(m => [String(m.id), hotwordLabel(m)]);
  h.push(tableBlock('Cấu Hình Âm Thanh / Mic',[
    check('micen','Bật Tắt Mic',c.audio.mic_enabled),
    check('mvad','Lọc khoảng lặng (VAD) khi chờ hotword máy chủ',c.audio.mic_vad_enabled!==false,'Giảm gửi âm thanh khi phòng yên tĩnh và gửi kèm 128 ms âm thanh trước lúc phát hiện tiếng nói.'),
    ...(!isMicroWakeWord ? [
      check('nsen','Lọc tiếng ồn môi trường AI (Noise Suppression - NS)',c.audio.ns_enabled===true,'Sử dụng mô hình mạng nơ-ron từ esp-sr để loại bỏ tiếng ồn quạt máy, điều hòa, tiếng gõ bàn phím (Mặc định: Tắt).'),
      check('agcen','Tự động cân bằng & khuếch đại giọng nói (Auto Gain Control - AGC)',c.audio.agc_enabled===true,'Tự động tăng âm lượng khi người nói đứng xa (3-5 mét) và chống vỡ tiếng (Limiter) khi nói sát micro (Mặc định: Tắt).'),
      input('agcgain','Mức khuếch đại mục tiêu AGC (dB: 0 - 30)',c.audio.agc_gain!=null?c.audio.agc_gain:12,'number','min="0" max="30"','12'),
    ] : []),
    check('conv','Chế độ hội thoại',c.audio.conversation_mode),
    check('bootsnd','Âm thanh khi khởi động',c.audio.startup_sound_enabled),
    input('vol','Âm Lượng (0-100)',c.audio.volume,'number','min="0" max="100"','70'),
    input('micgain','Khuếch đại Mic thủ công (gain 0.1-16)',c.audio.mic_gain,'number','min="0.1" max="16" step="0.1"','2.0'),
    input('pcmboost','Hệ số âm lượng Audio PCM RAW (0.1-16)',c.audio.pcm_volume_boost,'number','min="0.1" max="16" step="0.1"','1.0','Hệ số 1.0 giữ nguyên PCM; 0.5 giảm còn một nửa; lớn hơn 1.0 khuếch đại. Âm lượng tổng của loa vẫn tiếp tục được áp dụng.')
  ]));

  let hotwordTabContent = tableBlock('Cấu Hình Chế Độ Hotword / Đánh Thức',[
    select('hotword_mode','Chế độ Hotword / Đánh thức',hotwordModes,currentHotwordMode),
    select('wn_model',`Từ khóa ${localEngine}`,wakenetModels,c.audio.wakenet_model!=null?c.audio.wakenet_model:'0',
      isMicroWakeWord
        ? 'ESP32-S3 nhận diện từ khóa đã chọn. Thiết bị sẽ tải model mới sau khi lưu cấu hình và khởi động lại.'
        : 'Thiết bị nhận diện từ khóa tại chỗ khi chọn chế độ này.')
  ]);

  if (wnSupported && (c.audio.custom_hotwords_max ?? 5) > 0) {
    const customHotwords = c.audio.custom_hotwords || [];
    const customCount = c.audio.custom_hotwords_count || customHotwords.filter(cw => cw.active).length;
    const maxCustom = c.audio.custom_hotwords_max || 5;
    const sensitivityCell = model => {
      if (!isMicroWakeWord) return '';
      if (!model || model.probability_cutoff == null) return '<td></td>';
      const id = Number(model.id);
      return `<td>
        <div id="hwSensitivity-${id}" class="d-flex flex-wrap gap-2 align-items-end">
          <label class="small">Ngưỡng (probability_cutoff)
            <input class="form-control form-control-sm" type="number" min="0.000001" max="1" step="any"
                   data-cutoff value="${esc(model.probability_cutoff)}">
          </label>
          <label class="small">Cửa sổ (sliding_window_size)
            <input class="form-control form-control-sm" type="number" min="1" max="255" step="1"
                   data-window value="${esc(model.sliding_window_size)}">
          </label>
          <button type="button" class="btn btn-outline-primary btn-sm" onclick="saveHotwordSensitivity(${id})">Lưu độ nhạy</button>
          <button type="button" class="btn btn-outline-secondary btn-sm" onclick="saveHotwordSensitivity(${id}, true)">Mặc định</button>
          <small class="w-100" role="status" data-result>Thông số gốc: ${esc(model.default_probability_cutoff)} / ${esc(model.default_sliding_window_size)}</small>
        </div>
      </td>`;
    };

    const hwRows = models.filter(model => !model.is_custom).map(model => `<tr>
        <td><span class="badge bg-secondary">${Number(model.id) === 0 ? 'Mặc định' : 'Tích hợp'}</span> <strong>${esc(hotwordLabel(model))}</strong></td>
        <td><code>${esc(model.key)}</code></td>
        <td>${isMicroWakeWord ? 'Nhúng trong firmware' : 'Phân vùng model'}</td>
        ${sensitivityCell(model)}
        <td><span class="text-danger small fw-bold"><i class="bi bi-lock-fill"></i> Cố định (Không thể xóa)</span></td>
      </tr>`);

    for (let s = 0; s < maxCustom; s++) {
      const slotData = customHotwords.find(cw => cw.slot === s && cw.active);
      if (slotData) {
        hwRows.push(`<tr>
          <td><span class="badge bg-success">Tùy chỉnh ${s+1}</span> <strong>${esc(hotwordLabel({...slotData, is_custom: true}))}</strong></td>
          <td><code>${esc(slotData.key)}</code></td>
          <td>${fmtBytes(slotData.size || 0)}</td>
          ${sensitivityCell(models.find(model => model.is_custom && model.slot === s))}
          <td>
            <button type="button" class="btn btn-outline-danger btn-sm" data-hotword-name="${esc(slotData.name)}" onclick="deleteCustomHotword(${s}, this.dataset.hotwordName)">
              <i class="bi bi-trash"></i> Xóa
            </button>
          </td>
        </tr>`);
      }
    }

    let uploadCard = '';
    if (customCount < maxCustom) {
      uploadCard = `
        <div class="card bg-light border p-3 mt-3">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
            <div class="fw-bold text-primary"><i class="bi bi-cloud-arrow-up"></i> Tải Lên Hotword Mới (Còn trống ${maxCustom - customCount}/${maxCustom} slot)</div>
            ${isMicroWakeWord ? '' : `<a href="https://github.com/marion001/VBot_Client_Offline/tree/main/SOCKET_CONNECTION/ESP_WakeNet_Hotword_Sample" target="_blank" rel="noopener noreferrer" class="btn btn-outline-primary btn-sm">
              <i class="bi bi-github"></i> Danh Sách Mẫu WakeUp Hotword WakeNet
            </a>`}
          </div>
          <div id="hotwordUploadBox">
            <div class="row g-2 align-items-center">
              <div class="col-md-5">
                <label class="form-label small mb-1">${isMicroWakeWord ? 'Model microWakeWord v2 (.tflite)' : 'Model WakeNet (.bin)'}</label>
                <input class="form-control form-control-sm border-primary" type="file" id="hwFileInput" accept="${isMicroWakeWord ? '.tflite' : '.bin'}">
              </div>
              ${isMicroWakeWord ? `<div class="col-md-4">
                <label class="form-label small mb-1">Manifest của model (.json)</label>
                <input class="form-control form-control-sm" type="file" id="hwManifestInput" accept=".json">
              </div>` : ''}
              <div class="col-md-4">
                <label class="form-label small mb-1">Tên hiển thị gợi nhớ (tùy chọn):</label>
                <input class="form-control form-control-sm" type="text" id="hwNameInput" placeholder="Ví dụ: VBot Ơi">
              </div>
              <div class="col-md-3 d-flex align-items-end">
                <button type="button" id="hwUploadBtn" class="btn btn-primary btn-sm w-100" onclick="uploadCustomHotword()">
                  <i class="bi bi-upload"></i> Nạp Hotword
                </button>
              </div>
            </div>
            <div class="form-text mt-1 text-muted small">${isMicroWakeWord
              ? 'Chọn cặp .tflite (tối đa 256 KiB) và .json đi kèm. Sau khi tải lên, chọn từ khóa, lưu và khởi động lại.'
              : 'Chọn tệp WakeNet đã đóng gói (.bin, tối đa 2 MB). Hotword đã nạp sẽ xuất hiện trong danh sách từ khóa.'}</div>
          </div>
        </div>`;
    } else {
      uploadCard = `
        <div class="alert alert-warning py-2 mt-3 mb-0 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div><i class="bi bi-exclamation-triangle-fill"></i> Đã đạt giới hạn tối đa ${maxCustom} hotword tùy chỉnh. Vui lòng xóa bớt một hotword nếu muốn tải lên từ khóa mới.</div>
          ${isMicroWakeWord ? '' : `<a href="https://github.com/marion001/VBot_Client_Offline/tree/main/SOCKET_CONNECTION/ESP_WakeNet_Hotword_Sample" target="_blank" rel="noopener noreferrer" class="btn btn-outline-dark btn-sm text-nowrap">
            <i class="bi bi-github"></i> Danh Sách Mẫu WakeUp Hotword WakeNet
          </a>`}
        </div>`;
    }

    hotwordTabContent += `
      <div id="wakenetManagerCard" class="card shadow-sm mb-4">
        <div class="card-header bg-dark text-white fw-bold d-flex justify-content-between align-items-center">
          <span><i class="bi bi-mic"></i> Quản lý hotword tùy chỉnh (${esc(localEngine)})</span>
          <span class="badge bg-primary text-white">${customCount}/${maxCustom} Tùy chỉnh</span>
        </div>
        <div class="card-body">
          <div class="table-responsive">
            <table class="table table-sm table-hover align-middle mb-0">
              <thead class="table-light">
                <tr><th>Tên Hotword</th><th>Key nhận diện</th><th>Dung lượng</th>${isMicroWakeWord ? '<th>Độ nhạy</th>' : ''}<th>Thao tác</th></tr>
              </thead>
              <tbody>
                ${hwRows.join('')}
              </tbody>
            </table>
          </div>
          ${uploadCard}
        </div>
      </div>
    `;
  }
  h.push(hotwordTabContent);
  h.push(tableBlock('Cấu Hình mDNS',[
    check('mdns','Cho phép các thiết bị trong mạng LAN phát hiện ESP32 VBot Client',c.network?.mdns_enabled!==false)
  ]));
  if (c.network?.dlna_supported !== false) {
    h.push(tableBlock('Cấu Hình Phát Nhạc Không Dây DLNA / UPnP',[
      check('dlnaen','Kích hoạt DLNA MediaRenderer (Phát nhạc từ Zing MP3, Spotify, NhacCuaTui, BubbleUPnP, Windows Cast to Device qua WiFi)',c.network?.dlna_enabled!==false)
    ]));
  }
  if (c.network?.airplay_supported !== false) {
    h.push(tableBlock('Cấu Hình Apple AirPlay Receiver (iPhone / iPad / Mac)',[
      check('airplayen','Kích hoạt Apple AirPlay (Tự động xuất hiện trong Trung tâm điều khiển / Control Center của iPhone, iPad, Mac để phát nhạc không dây)',c.network?.airplay_enabled!==false)
    ]));
  }
  const customApiUrl=state.status?.ip?`http://${state.status.ip}`:location.origin;
  h.push(tableBlock('Cấu Hình MQTT',[
    check('mqen','Kích Hoạt MQTT',c.mqtt?.active||false),
    input('mqhost','Địa chỉ MQTT Broker',c.mqtt?.host||'','text','','192.168.1.10'),
    input('mqport','Cổng MQTT Broker',c.mqtt?.port||1883,'number','min="1" max="65535"','1883'),
    input('mquser','Tài khoản MQTT',c.mqtt?.username||'','text','',''),
    `<tr><td>Mật khẩu MQTT</td><td><div class="input-group"><input id="mqttPasswordInput" class="form-control border-success" name="mqpass" type="password" value="${esc(c.mqtt?.password||'')}"><span class="input-group-text"><input id="mqttPasswordVisible" class="form-check-input mt-0 me-2" type="checkbox" onchange="document.getElementById('mqttPasswordInput').type=this.checked?'text':'password'"><label for="mqttPasswordVisible">Hiển thị mật khẩu</label></span></div></td></tr>`,
    input('mqclient','Tên Client MQTT',c.mqtt?.client_name||'VBot_Client_ESP32','text','maxlength="39"','VBot_Client_ESP32'),
    `<tr><td>URL API</td><td><input class="form-control border-success" type="text" value="${esc(customApiUrl)}" readonly onclick="this.select()" title="Nhấn để chọn và sao chép URL API khi cấu hình Custom thủ công"></td></tr>`,
    `<tr><td></td><td><small class="text-danger">Dùng Custom Component VBot Assistant để liên kết ESP32 VBot Client lên Home Assistant: <a href="https://github.com/marion001/VBot_Offline_Custom_Component" target="_blank" rel="noopener noreferrer">marion001/VBot_Offline_Custom_Component</a></small></td></tr>`
  ]));
  h.push(tableBlock('Cấu Hình I2S Mic INMP441',[
    input('mbclk','SCK/BCLK',c.i2s_mic.bclk,'number','',String(gpioDefaults.mbclk)),
    input('mws','WS/LRC',c.i2s_mic.ws,'number','',String(gpioDefaults.mws)),
    input('mdin','SD',c.i2s_mic.din,'number','',String(gpioDefaults.mdin)),
    select('mch','Kênh Mic',[['L','Kênh Trái - Left (L)'],['R','Kênh Phải - Right (R)']],c.i2s_mic.channel)
  ]));
  h.push(tableBlock('Cấu Hình I2S DAC / MAX98357 (Giải mã âm thanh)',[
    input('dbclk','BCLK/SCK',c.i2s_dac.bclk,'number','',String(gpioDefaults.dbclk)),
    input('dlrc','LRC/WS',c.i2s_dac.lrc,'number','',String(gpioDefaults.dlrc)),
    input('ddout','DIN',c.i2s_dac.dout,'number','',String(gpioDefaults.ddout))
  ]));
  const btSlaveTable = tableBlock('Cấu Hình Nhận Bluetooth I2S & UART Slave (Từ ESP32 Thường)',[
    check('btsl_en','Kích hoạt nhận Bluetooth từ ESP32 thường',Boolean(c.bt_slave?.enabled),'Khi bật, ESP32-S3 sẽ kích hoạt luồng nhận tín hiệu âm thanh I2S từ ESP32 thường để phát ra loa và nháy LED WS2812. Xem <a href="https://github.com/marion001/VBot_Client_Offline/tree/main/SOCKET_CONNECTION/Bluetooth_ESP32_RECEIVER" target="_blank" rel="noopener noreferrer" class="text-primary text-decoration-underline fw-bold">hướng dẫn flash, nạp chương trình ESP32 kết nối với ESP32S3</a>.'),
    input('btsl_bclk','BCLK / Bit Clock GPIO',c.bt_slave?.bclk??gpioDefaults.btsl_bclk,'number','',String(gpioDefaults.btsl_bclk),'Chân nhận xung nhịp Bit Clock từ ESP32 thường.'),
    input('btsl_ws','WS / LRCK GPIO',c.bt_slave?.ws??gpioDefaults.btsl_ws,'number','',String(gpioDefaults.btsl_ws),'Chân nhận xung nhịp Word Select từ ESP32 thường.'),
    input('btsl_din','DIN / Data In GPIO',c.bt_slave?.din??gpioDefaults.btsl_din,'number','',String(gpioDefaults.btsl_din),'Chân nhận dữ liệu PCM từ ESP32 thường.'),
    input('btsl_tx','TX GPIO (Điều Khiển S3 -> ESP32)',c.bt_slave?.tx??gpioDefaults.btsl_tx,'number','',String(gpioDefaults.btsl_tx),'Chân TX UART của ESP32-S3 gửi lệnh điều khiển sang RX2 (GPIO16) của ESP32 thường (Mặc định: GPIO 1).'),
    input('btsl_rx','RX GPIO (Metadata ESP32 -> S3)',c.bt_slave?.rx??gpioDefaults.btsl_rx,'number','',String(gpioDefaults.btsl_rx),'Chân RX UART của ESP32-S3 nhận Tên bài hát/Ca sĩ từ TX2 (GPIO17) của ESP32 thường (Mặc định: GPIO 2).')
  ]);
  const speakEffects = [
    ['0', 'Mặc định'],
    ['1', 'Nháy theo nhạc (Audio VU Meter)'],
    ['2', 'Xung nhịp sóng âm (Audio Pulse)'],
    ['3', 'Ngọn lửa âm nhạc (Audio Fire)']
  ];
  const thinkEffects = [
    ['0', 'Mặc định (Sáng toàn bộ LED)'],
    ['1', 'Sao chổi xoay tròn (Spinning Comet)'],
    ['2', 'Thở dịu nhẹ (Breathe)']
  ];
  const muteEffects = [
    ['0', 'Mặc định (Sáng toàn bộ LED)'],
    ['1', 'Thở dịu nhẹ (Breathe)'],
    ['2', 'Sao chổi xoay tròn (Spinning Comet)']
  ];
  const errorEffects = [
    ['0', 'Thở dịu nhẹ (Breathe)'],
    ['1', 'Mặc định (Sáng toàn bộ LED)'],
    ['2', 'Chớp tắt cảnh báo (Strobe/Blink)'],
    ['3', 'Sao chổi xoay tròn (Spinning Comet)']
  ];
  h.push(tableBlock('Cấu Hình LED WS2812',[
    check('leden','Kích Hoạt',c.led.active),
    input('pled','LED GPIO',c.led.gpio,'number','',String(gpioDefaults.pled)),
    input('ledbr','Độ sáng LED (0-100)',c.led.brightness_percent,'number','min="0" max="100"','100'),
    input('ledcnt','Số lượng LED',c.led.count,'number','min="1" max="300"','12'),
    select('lspef','Hiệu ứng phát âm thanh TTS / Nói',speakEffects,String(c.led.speak_effect??0)),
    select('lthkef','Hiệu ứng LED khi đánh thức',thinkEffects,String(c.led.think_effect??0)),
    color('lthink','Màu LED khi đánh thức',c.led.think_color),
    select('lmuteef','Hiệu ứng LED khi Mic bị tắt',muteEffects,String(c.led.mute_effect??0)),
    color('lmute','Màu LED khi Mic bị tắt',c.led.mute_color),
    select('lerref','Hiệu ứng LED báo lỗi mất kết nối máy chủ',errorEffects,String(c.led.error_effect??0)),
    color('lerrclr','Màu LED báo lỗi mất kết nối máy chủ',c.led.error_color||'#FF2814')
  ]));
  h.push(tableBlock('Cấu Hình Nút Nhấn / Rotary Encoder',[
    //section('Cấu Hình Chế Độ Nút Nhấn'),
    check('btnen','Kích Hoạt',c.button.active),
    select('inputmode','Chế độ sử dụng nút nhấn',inputModes,c.button.input_mode||'button'),
    select('wla','Hành động nhấn giữ WakeUP / Rotary SW',wakeActions,c.button.wakeup_long_action||'stop_audio'),
    select('wda','Hành động nhấn đúp WakeUP / Rotary SW',wakeActions,c.button.wakeup_double_action||'none'),
    select('mla','Hành động nhấn giữ Mic',wakeActions,c.button.mic_long_action||'none'),
    select('mda','Hành động nhấn đúp Mic',wakeActions,c.button.mic_double_action||'none'),
    select('vupla','Hành động nhấn giữ Volume+',wakeActions,c.button.vol_up_long_action||'none'),
    select('vupda','Hành động nhấn đúp Volume+',wakeActions,c.button.vol_up_double_action||'none'),
    select('vdnla','Hành động nhấn giữ Volume-',wakeActions,c.button.vol_down_long_action||'none'),
    select('vdnda','Hành động nhấn đúp Volume-',wakeActions,c.button.vol_down_double_action||'none'),
    input('bsdelay','Thời gian trễ ổn định khi khởi động ms',c.button.startup_delay_ms??3000,'number','min="0" max="10000"','3000'),
    input('bdbp','Thời gian khi nhấn (debounce) ms',c.button.press_debounce_ms,'number','min="10" max="1000"','50'),
    input('bdbr','Thời gian khi thả (debounce) ms',c.button.release_debounce_ms,'number','min="10" max="1000"','50'),
    input('bhold','Thời gian nhấn giữ nút (debounce) ms',c.button.hold_ms,'number','min="300" max="10000"','1500'),
    section('Cấu Hình Sử Dụng Nút Nhấn Thường'),
    select('btnlevel','Mức kích hoạt nút nhấn',buttonActiveLevels,c.button.active_level||'low'),
    input('bmic','Nút nhấn Mic GPIO',c.button.mic,'number','',String(gpioDefaults.bmic)),
    input('bup','Nút nhấn Volume+ GPIO',c.button.volume_up,'number','',String(gpioDefaults.bup)),
    input('bdn','Nút nhấn Volume- GPIO',c.button.volume_down,'number','',String(gpioDefaults.bdn)),
    input('bwake','Nút nhấn WakeUP GPIO',c.button.wakeup,'number','',String(gpioDefaults.bwake)),
    section('Cấu Hình Nút Nhấn Dạng Xoay (Rotary Encoder)'),
    input('rclk','Rotary Encoder CLK GPIO',c.rotary?.clk??gpioDefaults.rclk,'number','',String(gpioDefaults.rclk)),
    input('rdt','Rotary Encoder DT GPIO',c.rotary?.dt??gpioDefaults.rdt,'number','',String(gpioDefaults.rdt)),
    input('rsw','Rotary Encoder SW GPIO',c.rotary?.sw??gpioDefaults.rsw,'number','',String(gpioDefaults.rsw)),
    input('rstep','Bước âm lượng khi xoay Rotary',c.rotary?.volume_step??2,'number','min="1" max="20"','2')
  ]));
  h.push(tableBlock('Cấu Hình Hệ Thống & Quản Lý Nhiệt',[
    check('dfsen','Giảm nhiệt độ chip bằng DFS (Dynamic Frequency Scaling)',c.system?.dfs_enabled===true,'Tự động hạ xung nhịp chip xuống 160MHz ở trạng thái chờ giúp giảm nhiệt 8-12°C và tăng lên 240MHz khi xử lý giọng nói / phát nhạc.'),
    check('logs','Hiển thị logs ra Serial (Baud rate 115200)',c.logs.serial)
  ]));
  const defaults=[['Mic (GPIO Mặc Định)','WS 4 · SCK 5 · SD 6'],['MAX98357 (GPIO Mặc Định)','DIN 7 · BCLK 15 · LRC 16'],['Bluetooth I2S & UART (Mặc Định)','BCLK 14 · WS 21 · DIN 47 · TX 1 · RX 2'],['LED (GPIO Mặc Định)','GPIO48'],['Button (GPIO Mặc Định)','Wake 42 · Vol- 39 · Vol+ 40 · Mic 41']];
  document.getElementById('configMount').innerHTML=`<section class="config-shell">
    <div class="config-title"><h2>Cấu hình thiết bị</h2><span>ESP32-S3 N16R8 · Thay đổi được áp dụng sau khi khởi động lại</span></div>
    <ul class="nav nav-tabs" role="tablist">
      <li class="nav-item"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#cfgServer" type="button">Máy chủ</button></li>
      <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#cfgAudio" type="button">Âm thanh</button></li>
      <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#cfgHotword" type="button">Cấu Hình Hotword WakeUP</button></li>
      <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#cfgNetwork" type="button">Mạng & MQTT</button></li>
      <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#cfgGpio" type="button">Cấu Hình GPIO (LED, MIC, Bluetooth, Audio)</button></li>
      <li class="nav-item"><button id="tabBtSlaveGpioBtn" class="nav-link" data-bs-toggle="tab" data-bs-target="#cfgBtSlaveGpio" type="button"><i class="bi bi-cpu"></i> Cấu Hình GPIO Bluetooth ESP32</button></li>
      <li class="nav-item"><button id="tabBtControlBtn" class="nav-link" data-bs-toggle="tab" data-bs-target="#cfgBtControl" type="button"><i class="bi bi-bluetooth"></i> Bluetooth Control</button></li>
      <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#cfgLed" type="button"><i class="bi bi-lightbulb"></i> LED Effects Control</button></li>
      <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#cfgSystem" type="button">Hệ thống</button></li>
    </ul>
    <div class="tab-content">
      <div class="tab-pane fade show active" id="cfgServer">${h[0]}</div>
      <div class="tab-pane fade" id="cfgAudio">${h[1]}</div>
      <div class="tab-pane fade" id="cfgHotword">${h[2]}</div>
      <div class="tab-pane fade" id="cfgNetwork">${h[3]}${h[4]}${h[5]}${h[6]}</div>
      <div class="tab-pane fade" id="cfgGpio"><div class="gpio-guide">${defaults.map(x=>`<div class="gpio-chip"><strong>${esc(x[0])}</strong><br>${esc(x[1])}</div>`).join('')}</div><div id="gpioValidation"></div>${h[7]}${h[8]}${btSlaveTable}${h[9]}${h[10]}</div>
      <div class="tab-pane fade" id="cfgBtSlaveGpio">
        <section class="led-control-card">
          <div class="led-control-heading">
            <div>
              <h3><i class="bi bi-cpu text-primary"></i> Cấu Hình GPIO Bluetooth ESP32 (A2DP Receiver)</h3>
              <p>Cấu hình động các chân I2S Master, UART và 4 Nút Bấm Cứng trên chip ESP32 thường. Cài đặt được lưu trực tiếp vào NVS flash của ESP32 thường qua UART.</p>
            </div>
            <button id="refreshBtSlavePinsBtn" type="button" class="btn btn-outline-primary btn-sm" onclick="loadBtSlavePins()"><i class="bi bi-arrow-repeat"></i> Đọc lại từ ESP32</button>
          </div>

          <div class="alert alert-info py-2 small mb-3">
            <strong><i class="bi bi-info-circle"></i> Sơ đồ đấu dây chuẩn (ESP32 Thường nối sang ESP32-S3):</strong><br>
            • <b>I2S BCLK</b> (ESP32 Thường) nối sang <b>GPIO 14</b> (ESP32-S3)<br>
            • <b>I2S WS / LRCK</b> (ESP32 Thường) nối sang <b>GPIO 21</b> (ESP32-S3)<br>
            • <b>I2S DATA OUT</b> (ESP32 Thường) nối sang <b>GPIO 47 / DIN</b> (ESP32-S3)<br>
            • <b>UART RX</b> (ESP32 Thường) nối sang <b>GPIO 1 / TX</b> (ESP32-S3)<br>
            • <b>UART TX</b> (ESP32 Thường) nối sang <b>GPIO 2 / RX</b> (ESP32-S3)
          </div>

          <div class="row g-3">
            <div class="col-md-6">
              <div class="card p-3 border shadow-sm h-100">
                <h5 class="text-primary mb-3"><i class="bi bi-music-note-beamed"></i> Âm Thanh I2S & Giao Tiếp UART</h5>
                <div class="mb-3">
                  <label class="form-label fw-bold">I2S Bit Clock (BCLK) <small class="text-muted">(Mặc định: 26)</small></label>
                  <input type="number" id="btPinBclk" class="form-control" value="26" min="0" max="39">
                </div>
                <div class="mb-3">
                  <label class="form-label fw-bold">I2S Word Select (WS / LRCK) <small class="text-muted">(Mặc định: 25)</small></label>
                  <input type="number" id="btPinWs" class="form-control" value="25" min="0" max="39">
                </div>
                <div class="mb-3">
                  <label class="form-label fw-bold">I2S Data Out (DOUT) <small class="text-muted">(Mặc định: 22)</small></label>
                  <input type="number" id="btPinDout" class="form-control" value="22" min="0" max="39">
                </div>
                <div class="mb-3">
                  <label class="form-label fw-bold">UART2 RXD (Nhận từ ESP32-S3) <small class="text-muted">(Mặc định: 16)</small></label>
                  <input type="number" id="btPinRx" class="form-control" value="16" min="0" max="39">
                </div>
                <div class="mb-3">
                  <label class="form-label fw-bold">UART2 TXD (Gửi sang ESP32-S3) <small class="text-muted">(Mặc định: 17)</small></label>
                  <input type="number" id="btPinTx" class="form-control" value="17" min="0" max="39">
                </div>
              </div>
            </div>

            <div class="col-md-6">
              <div class="card p-3 border shadow-sm h-100">
                <h5 class="text-primary mb-3"><i class="bi bi-hand-index-thumb"></i> 4 Nút Bấm Cứng Vật Lý (INPUT_PULLUP)</h5>
                <div class="mb-3">
                  <label class="form-label fw-bold">Nút 1 - Play/Pause / Disconnect <small class="text-muted">(Mặc định: 32)</small></label>
                  <input type="number" id="btPinBtn1" class="form-control" value="32" min="0" max="39">
                  <small class="text-muted d-block mt-1">Nhấn nhả: Play/Pause | Nhấn giữ: Ngắt Bluetooth</small>
                </div>
                <div class="mb-3">
                  <label class="form-label fw-bold">Nút 2 - Next / Replay / Vol+ <small class="text-muted">(Mặc định: 33)</small></label>
                  <input type="number" id="btPinBtn2" class="form-control" value="33" min="0" max="39">
                  <small class="text-muted d-block mt-1">Nhấn nhả: Next bài | Nhấn đúp: Phát lại từ đầu | Nhấn giữ: Tăng âm lượng</small>
                </div>
                <div class="mb-3">
                  <label class="form-label fw-bold">Nút 3 - Previous / Replay / Vol- <small class="text-muted">(Mặc định: 27)</small></label>
                  <input type="number" id="btPinBtn3" class="form-control" value="27" min="0" max="39">
                  <small class="text-muted d-block mt-1">Nhấn nhả: Prev bài | Nhấn đúp: Phát lại từ đầu | Nhấn giữ: Giảm âm lượng</small>
                </div>
                <div class="mb-3">
                  <label class="form-label fw-bold">Nút 4 - Sync / Restart ESP32 <small class="text-muted">(Mặc định: 13)</small></label>
                  <input type="number" id="btPinBtn4" class="form-control" value="13" min="0" max="39">
                  <small class="text-muted d-block mt-1">Nhấn nhả: Đồng bộ trạng thái | Nhấn giữ > 2s: Khởi động lại ESP32</small>
                </div>
              </div>
            </div>
          </div>

          <div class="alert alert-warning py-2 small my-3">
            <strong class="text-danger"><i class="bi bi-exclamation-triangle-fill"></i> Lưu ý chân GPIO trên ESP32 thường:</strong><br>
            • <b>Không dùng GPIO 6 – 11</b> (chân nối chip Flash nội bộ).<br>
            • <b>Nút bấm KHÔNG DÙNG GPIO 34, 35, 36, 39</b> (vì các chân này là Input-only, không có trở kéo lên nội pull-up).<br>
            • <b>Hạn chế dùng GPIO 0, 2, 12, 15</b> (các chân Strapping ảnh hưởng chế độ boot của chip).
          </div>

          <div class="d-flex flex-wrap gap-2 justify-content-center my-3">
            <button type="button" class="btn btn-primary px-4 py-2" onclick="saveBtSlavePins()"><i class="bi bi-save"></i> Lưu & Áp Dụng Cho ESP32 Thường</button>
            <button type="button" class="btn btn-outline-danger px-3 py-2" onclick="resetBtSlavePins()"><i class="bi bi-arrow-counterclockwise"></i> Khôi Phục Chân Mặc Định</button>
          </div>
          <div id="btSlavePinsMsg" class="small text-center mt-2 fw-bold" role="status"></div>
        </section>
      </div>
      <div class="tab-pane fade" id="cfgBtControl">
        <section class="led-control-card">
          <div class="led-control-heading">
            <div>
              <h3><i class="bi bi-bluetooth text-primary"></i> Điều Khiển Nhạc Bluetooth</h3>
              <p>Điều khiển phát nhạc, chuyển bài và kết nối với ESP32 thường qua giao tiếp UART & I2S.</p>
            </div>
            <button id="refreshBtBtn" type="button" class="btn btn-outline-primary btn-sm"><i class="bi bi-arrow-repeat"></i> Làm mới</button>
          </div>
          
          <div class="card mb-3 p-3 bg-light border-0 shadow-sm">
            <div class="row align-items-center">
              <div class="col-md-7">
                <div class="mb-2"><strong class="text-secondary">Trạng thái phát:</strong> <span id="btStatusBadge" class="badge bg-secondary">Chưa kết nối</span></div>
                <div class="mb-2"><strong class="text-secondary">Thiết bị đang kết nối:</strong> <span id="btPeerDevice" class="badge bg-success">Chưa có thiết bị nào</span></div>
                <div class="mb-2"><strong class="text-secondary">Tên Bluetooth của loa:</strong> <span id="btDeviceName" class="badge bg-primary">--</span></div>
                <div class="mb-1"><strong class="text-secondary">Bài hát:</strong> <span id="btTrackTitle" class="fw-bold text-primary">--</span></div>
                <div class="mb-1"><strong class="text-secondary">Ca sĩ:</strong> <span id="btTrackArtist" class="text-muted">--</span></div>
                <div><strong class="text-secondary">Album:</strong> <span id="btTrackAlbum" class="text-muted">--</span></div>
              </div>
              <div class="col-md-5 text-md-end mt-3 mt-md-0">
                <button type="button" class="btn btn-outline-danger btn-sm" onclick="sendBtCommand('DISCONNECT')"><i class="bi bi-x-circle"></i> Ngắt kết nối</button>
              </div>
            </div>
          </div>

          <div class="d-flex flex-wrap gap-2 justify-content-center my-3">
            <button type="button" class="btn btn-outline-secondary px-3 py-2" onclick="sendBtCommand('PREV')"><i class="bi bi-skip-start-fill"></i> Bài trước</button>
            <button type="button" class="btn btn-primary px-4 py-2" onclick="sendBtCommand('PLAY')"><i class="bi bi-play-fill"></i> Phát</button>
            <button type="button" class="btn btn-warning px-4 py-2" onclick="sendBtCommand('PAUSE')"><i class="bi bi-pause-fill"></i> Tạm dừng</button>
            <button type="button" class="btn btn-outline-secondary px-3 py-2" onclick="sendBtCommand('NEXT')"><i class="bi bi-skip-end-fill"></i> Bài tiếp theo</button>
          </div>
          <div id="btControlMsg" class="small text-center text-muted mb-3" role="status"></div>
        </section>
      </div>
      <div class="tab-pane fade" id="cfgSystem">${h[11]}</div>
      <div class="tab-pane fade" id="cfgLed">
        <section class="led-control-card">
          <div class="led-control-heading"><div><h3>LED Effects Control</h3><p>Điều khiển màu và hiệu ứng LED WS2812 của ESP32 Client.</p></div><button id="refreshLedControlBtn" type="button" class="btn btn-outline-primary btn-sm"><i class="bi bi-arrow-repeat"></i> Làm mới</button></div>
          <div class="led-control-power"><button id="ledPowerBtn" type="button" class="btn btn-success"><i class="bi bi-lightbulb"></i> Bật LED</button><span id="ledControlState" class="led-control-state">Đang tải trạng thái...</span></div>
          <div class="led-control-grid">
            <label class="led-control-field" for="ledControlColor"><span>Màu sắc</span><input id="ledControlColor" type="color" class="form-control form-control-color" value="#ffb464" title="Chọn màu LED"></label>
            <label class="led-control-field" for="ledControlBrightness"><span>Độ sáng <b id="ledControlBrightnessValue">255</b> / 255</span><input id="ledControlBrightness" type="range" class="form-range" min="0" max="255" step="1" value="255"></label>
            <label class="led-control-field" for="ledControlEffect"><span>Hiệu ứng</span><select id="ledControlEffect" class="form-select"><option value="solid">Solid</option><option value="breathe">Breathe</option><option value="pulse">Pulse</option><option value="color_loop">Color Loop</option><option value="rainbow">Rainbow</option><option value="color_wipe">Color Wipe</option><option value="chase">Chase</option><option value="theater_chase">Theater Chase</option><option value="twinkle">Twinkle</option><option value="sparkle">Sparkle</option><option value="scanner">Scanner</option><option value="fire">Fire</option><option value="candle">Candle</option><option value="strobe">Strobe</option></select></label>
          </div>
          <div id="ledControlStatus" class="small mt-2" role="status" aria-live="polite"></div>
          <p class="small text-muted mb-1">Có thể chọn màu trước, sau đó chọn hiệu ứng thì hiệu ứng sẽ áp dụng màu được chọn.</p>
          <p class="small text-muted mb-0">Hiệu ứng LED của trợ lý được ưu tiên khi đang nghe hoặc phát âm thanh. Điều khiển thủ công hoạt động ở trạng thái chờ hoặc MUTE.</p>
        </section>
      </div>
    </div>
  </section><div class="save-bar"><small>Mọi thay đổi được kiểm tra trước khi lưu vào NVS.</small><button id="saveConfigBtn" class="btn btn-success" type="submit">Lưu cấu hình & khởi động lại</button></div>`;
}

function renderActions(){
  const hardwareReady=state.status.hardware_gpio_valid!==false;
  const hwDisabled=hardwareReady?'':'disabled title="GPIO đang ở chế độ an toàn"';
  const hardwareWarning=hardwareReady?'':`<tr><td>Cảnh báo phần cứng</td><td><div class="alert alert-danger py-2 mb-0">Cấu hình GPIO không hợp lệ. Phát âm thanh, TTS và kiểm tra LED đã bị khóa; WebUI và các chức năng sửa cấu hình vẫn hoạt động.</div></td></tr>`;
  document.getElementById('actionsMount').innerHTML=`<table class="table table-bordered align-middle bg-white shadow-sm">
    ${section('Hành Động, Thao Tác Khác')}
    ${hardwareWarning}
    <tr><td>Chương Trình, Firmware</td><td><a class="btn btn-outline-primary btn-sm me-2 mb-2" href="/update">Flash Chương Trình, Firmware</a><button id="checkUpdateBtn" type="button" class="btn btn-outline-primary btn-sm me-2 mb-2">Kiểm tra phiên bản mới</button><a class="btn btn-info btn-sm me-2 mb-2" href="/VBot_Client_Info" target="_blank">API VBot Client</a><a class="btn btn-info btn-sm mb-2" href="/api/webui_state" target="_blank">API WebUI State</a></td></tr>
    <tr><td>Cấu Hình WiFi</td><td><button id="scanWifiBtn" type="button" class="btn btn-outline-primary btn-sm me-2 mb-2">Quét mạng WiFi</button><form class="d-inline-block" method="post" action="/connect_wifi" data-confirm="Bạn có chắc chắn muốn kết nối đến mạng WiFi này?"><input id="wifiSsid" class="form-control border-success form-control-sm d-inline-block me-2 mb-2" style="width:220px" name="ssid" type="text" placeholder="Tên mạng Wifi"><input class="form-control border-success form-control-sm d-inline-block me-2 mb-2" style="width:220px" name="password" type="text" placeholder="Mật khẩu Wifi"><button class="btn btn-success btn-sm mb-2">Kết nối WiFi</button></form><div id="wifiScanResult" class="mt-2"></div></td></tr>
    <tr><td>Sao Lưu, Khôi Phục Cấu Hình</td><td><form class="d-inline" method="get" action="/download_config"><button class="btn btn-outline-info btn-sm me-2 mb-2">Tải xuống cấu hình Config</button></form><form class="d-inline-block" method="post" action="/restore_config" enctype="multipart/form-data" data-confirm="Bạn có chắc chắn muốn khôi phục cấu hình từ tệp đã chọn?"><input class="form-control border-success form-control-sm d-inline-block me-2 mb-2" style="width:260px" name="config" type="file" accept=".json,application/json" required><button class="btn btn-success btn-sm mb-2">Tải lên cấu hình khôi phục</button></form></td></tr>
    <tr><td>Âm Thanh</td><td><form class="d-inline-block" method="post" action="/play_url"><input class="form-control border-success form-control-sm d-inline-block me-2 mb-2" style="width:320px" name="audio_url" type="url" placeholder="http://.../audio.mp3" ${hwDisabled}><button class="btn btn-success btn-sm me-2 mb-2" ${hwDisabled}>Play URL</button></form><form class="d-inline" method="post" action="/stop_audio"><button class="btn btn-warning btn-sm mb-2">Stop Audio</button></form></td></tr>
    <tr><td>Google Translate TTS</td><td><form class="d-inline-block" method="post" action="/google_tts"><input id="ttsTextInput" class="form-control border-success form-control-sm d-inline-block me-2 mb-2" style="width:420px" name="text" type="text" placeholder="Nhập nội dung tiếng Việt cần phát" required ${hwDisabled}><button class="btn btn-success btn-sm me-2 mb-2" ${hwDisabled}>Phát TTS</button></form><div id="ttsByteCount" class="small text-muted">0 / 240 byte UTF-8</div><div class="small text-muted">ESP32 có thể phát HTTPS trực tiếp; audio_proxy chỉ được dùng khi cấu hình yêu cầu hoặc làm phương án dự phòng.</div></td></tr>
    <tr><td>Test hiệu ứng LED</td><td><form class="d-inline-block" method="post" action="/test_led"><select class="form-select border-success form-select-sm d-inline-block me-2 mb-2" style="width:180px" name="effect" ${hwDisabled}>${ledEffects.map(x=>`<option>${x}</option>`).join('')}</select><button class="btn btn-info btn-sm mb-2" ${hwDisabled}>Kiểm tra hiệu ứng</button></form></td></tr>
    <tr><td>Hệ thống</td><td><form class="d-inline" method="post" action="/resetwifi" data-confirm="Bạn có chắc chắn muốn đặt lại cấu hình WiFi?"><button class="btn btn-outline-danger btn-sm me-2 mb-2">Reset WiFi</button></form><form class="d-inline" method="post" action="/resetnvs" data-confirm="Bạn có chắc chắn muốn đặt lại cấu hình Config?"><button class="btn btn-outline-danger btn-sm me-2 mb-2">Đặt lại cấu hình Config</button></form><form class="d-inline" method="post" action="/restart"><button class="btn btn-danger btn-sm me-2 mb-2">Khởi động lại ESP</button></form><form class="d-inline" method="post" action="/factoryreset" data-confirm="Bạn có chắc chắn muốn đặt lại toàn bộ cấu hình Config và Wifi?"><button class="btn btn-danger btn-sm mb-2">Đặt lại Cấu Hình Config và Wifi</button></form></td></tr>
  </table>`;
}

function renderLittleFsPlaceholder(){
  const mount=document.getElementById('littlefsMount');
  if(!mount)return;
  mount.innerHTML=tableBlock('Thông Tin Bộ Nhớ LittleFS',[
    `<tr><td>Thông tin</td><td><button id="showFsBtn" type="button" class="btn btn-outline-primary btn-sm me-2 mb-2">Hiển thị thông tin</button></td></tr>`
  ],'table-hover');
  document.getElementById('showFsBtn').addEventListener('click',renderLittleFs);
}

async function renderLittleFs(){
  const mount=document.getElementById('littlefsMount');
  if(!mount)return;
  try{
    mount.innerHTML=tableBlock('Thông Tin Bộ Nhớ LittleFS',[
      `<tr><td>Trạng thái</td><td><span class="text-primary">Đang tải thông tin LittleFS...</span></td></tr>`
    ],'table-hover');
    const r=await fetch('/api/littlefs',{cache:'no-store'});
    const data=await r.json();
    if(!data.success)throw new Error(data.message||'Không đọc được LittleFS');
    const usedPct=data.total_bytes?Math.round((data.used_bytes/data.total_bytes)*100):0;
    let rows=`
      <tr><td>Tổng dung lượng</td><td>${fmtBytes(data.total_bytes||0)}</td></tr>
      <tr><td>Dung lượng đã dùng</td><td>${fmtBytes(data.used_bytes||0)} (${usedPct}%)</td></tr>
      <tr><td>Dung lượng còn trống</td><td>${fmtBytes(data.free_bytes||0)}</td></tr>
      <tr><td>Chức năng</td><td>
        <button id="refreshFsBtn" type="button" class="btn btn-outline-primary btn-sm me-2 mb-2">Danh Sách File</button>
        <form class="d-inline" method="post" action="/littlefs_format" data-confirm="Format bộ nhớ LittleFS? Sau khi format cần nạp lại giao diện WebUI bằng file littlefs.bin">
        <button class="btn btn-danger btn-sm me-2 mb-2">Format filesystem</button></form>
      </td></tr>`;
    const files=Array.isArray(data.files)?data.files:[];
    rows+=`<tr><td>Danh sách file</td><td><div class="table-responsive"><table class="table table-sm table-bordered mb-0"><thead><tr><th>Loại</th><th>Đường dẫn</th><th>Dung lượng</th></tr></thead><tbody>`;
    rows+=files.length?files.map(f=>`<tr><td>${f.directory?'Thư mục':'File'}</td><td><code>${esc(f.path)}</code></td><td>${f.directory?'-':fmtBytes(f.size||0)}</td></tr>`).join(''):`<tr><td colspan="3" class="text-muted">LittleFS chưa có file</td></tr>`;
    rows+=`</tbody></table></div></td></tr>`;
    mount.innerHTML=tableBlock('Thông Tin Bộ Nhớ LittleFS', [rows], 'table-hover');
    document.getElementById('refreshFsBtn').addEventListener('click',renderLittleFs);
    bindPostForms(mount);
  }catch(err){
    mount.innerHTML=tableBlock('Thông Tin Bộ Nhớ LittleFS',[
      `<tr><td>Trạng thái</td><td><span class="text-danger">${esc(String(err))}</span></td></tr>`,
      `<tr><td>Chức năng</td><td><button id="showFsBtn" type="button" class="btn btn-outline-primary btn-sm me-2 mb-2">Thử lại</button></td></tr>`
    ],'table-hover');
    document.getElementById('showFsBtn').addEventListener('click',renderLittleFs);
  }
}

function wifiReconnectMessage(){
  return 'Đã gửi cấu hình WiFi. Nếu ESP32 đổi IP hoặc khởi động lại, trình duyệt có thể mất kết nối tới địa chỉ cũ. Vui lòng mở lại WebUI bằng IP mới của ESP32.';
}

function updateHotwordModeUi(){
  const mode=document.querySelector('[name=hotword_mode]')?.value;
  const isWn=mode==='wakenet';
  document.querySelector('[name=wn_model]')?.closest('tr')?.classList.toggle('mode-hidden',!isWn);
  const card=document.getElementById('wakenetManagerCard');
  if(card)card.style.display=isWn?'':'none';
}

function updateInputModeUi(){
  const rotary=document.querySelector('[name=inputmode]')?.value==='rotary';
  ['btnlevel','bmic','bup','bdn','bwake'].forEach(n=>document.querySelector(`[name=${n}]`)?.closest('tr')?.classList.toggle('mode-hidden',rotary));
  ['rclk','rdt','rsw','rstep'].forEach(n=>document.querySelector(`[name=${n}]`)?.closest('tr')?.classList.toggle('mode-hidden',!rotary));
  document.querySelectorAll('#cfgGpio th[colspan]').forEach(th=>{
    const t=th.textContent||'';
    if(t.includes('Nút Nhấn Thường'))th.closest('tr')?.classList.toggle('mode-hidden',rotary);
    if(t.includes('Dạng Xoay'))th.closest('tr')?.classList.toggle('mode-hidden',!rotary);
  });
}

function validateGpioUi(){
  const get=n=>document.querySelector(`[name=${n}]`)?.valueAsNumber;
  const enabled=n=>!!document.querySelector(`[name=${n}]`)?.checked;
  const rotary=document.querySelector('[name=inputmode]')?.value==='rotary';
  const standalone=document.querySelector('[name=startupmode]')?.value==='standalone';
  const pins=[];
  if(enabled('leden'))pins.push(['pled','LED WS2812',get('pled'),'out']);
  if(!standalone)pins.push(['mbclk','Mic SCK',get('mbclk'),'out'],['mws','Mic WS',get('mws'),'out'],['mdin','Mic SD',get('mdin'),'in']);
  pins.push(['dbclk','DAC BCLK',get('dbclk'),'out'],['dlrc','DAC LRC',get('dlrc'),'out'],['ddout','DAC DIN',get('ddout'),'out']);
  if(enabled('btsl_en'))pins.push(['btsl_bclk','Bluetooth BCLK',get('btsl_bclk'),'in'],['btsl_ws','Bluetooth WS',get('btsl_ws'),'in'],['btsl_din','Bluetooth DIN',get('btsl_din'),'in'],['btsl_tx','Bluetooth UART TX',get('btsl_tx'),'out'],['btsl_rx','Bluetooth UART RX',get('btsl_rx'),'in']);
  if(enabled('btnen')){
    if(rotary)pins.push(['rclk','Rotary CLK',get('rclk'),'pullup'],['rdt','Rotary DT',get('rdt'),'pullup'],['rsw','Rotary SW',get('rsw'),'pullup']);
    else {
      const activeHigh=document.querySelector('[name=btnlevel]')?.value==='high';
      const kind=activeHigh?'pulldown':'pullup';
      pins.push(['bmic','Button Mic',get('bmic'),kind],['bup','Volume+',get('bup'),kind],['bdn','Volume-',get('bdn'),kind],['bwake','WakeUp',get('bwake'),kind]);
    }
  }
  document.querySelectorAll('#cfgGpio input[type=number]').forEach(el=>el.setCustomValidity(''));
  const errors=[];
  const validPin=p=>Number.isInteger(p)&&((p>=0&&p<=21)||(p>=38&&p<=48));
  const canOut=p=>validPin(p)&&p!==46;
  const straps=[0,3,45,46];
  const fastLed=[2,4,5,12,13,14,15,16,17,18,19,21,48];
  pins.forEach(([field,label,pin,kind])=>{
    let reason='';
    if(!validPin(pin))reason='không hợp lệ với chip';
    else if((kind==='out'||kind==='pullup'||kind==='pulldown')&&!canOut(pin))reason=`không hỗ trợ ${kind==='pulldown'?'INPUT_PULLDOWN':(kind==='pullup'?'INPUT_PULLUP':'output')}`;
    else if(straps.includes(pin))reason='là chân boot strap';
    else if(field==='pled'&&!fastLed.includes(pin))reason='không được FastLED hỗ trợ trong firmware';
    if(reason){errors.push(`${label} GPIO${pin}: ${reason}`);document.querySelector(`[name=${field}]`)?.setCustomValidity(`${label}: ${reason}`);}
  });
  for(let i=0;i<pins.length;i++)for(let j=i+1;j<pins.length;j++)if(pins[i][2]===pins[j][2]){
    const text=`${pins[i][1]} trùng ${pins[j][1]} tại GPIO${pins[i][2]}`;errors.push(text);
    document.querySelector(`[name=${pins[i][0]}]`)?.setCustomValidity(text);document.querySelector(`[name=${pins[j][0]}]`)?.setCustomValidity(text);
  }
  const box=document.getElementById('gpioValidation');
  if(box)box.innerHTML=errors.length?`<div class="alert alert-danger gpio-alert"><strong>Chưa thể lưu cấu hình GPIO</strong>\n${esc(errors.join('\n'))}</div>`:`<div class="alert alert-success gpio-alert"><strong>GPIO hợp lệ.</strong> Có thể lưu cấu hình an toàn.</div>`;
  return errors.length===0;
}

function bindPostForms(root=document){
  root.querySelectorAll('form[method=post]').forEach(f=>{
    if(f.dataset.bound==='1')return;
    f.dataset.bound='1';
    f.addEventListener('submit',async e=>{
      e.preventDefault();
      const action=f.getAttribute('action')||'';
      if(action==='/save'||action.endsWith('/save')){
        if(!validateGpioUi()){
          const gpioTab=document.querySelector('[data-bs-target="#cfgGpio"]');
          if(gpioTab){if(window.bootstrap)bootstrap.Tab.getOrCreateInstance(gpioTab).show();else gpioTab.click();}
          setTimeout(()=>{
            const inv=f.querySelector('#cfgGpio :invalid')||f.querySelector(':invalid');
            if(inv&&typeof inv.reportValidity==='function')inv.reportValidity();
            else f.reportValidity();
          },150);
          return;
        }
      }
      const room=f.elements.namedItem('croom');
      if(room){
        room.value=room.value.trim().normalize('NFC');
        room.setCustomValidity(/^[\p{L}\p{N}\p{M} _./()&+\-]{0,40}$/u.test(room.value)?'':'Tên phòng tối đa 40 ký tự, dùng chữ, số, khoảng trắng và _ . - ( ) / & +');
        room.oninput=()=>room.setCustomValidity('');
      }
      const invalidEl=f.querySelector(':invalid');
      if(invalidEl){
        const pane=invalidEl.closest('.tab-pane');
        if(pane){
          const tabBtn=document.querySelector(`[data-bs-target="#${pane.id}"]`);
          if(tabBtn){if(window.bootstrap)bootstrap.Tab.getOrCreateInstance(tabBtn).show();else tabBtn.click();}
        }
        setTimeout(()=>{
          if(typeof invalidEl.reportValidity==='function')invalidEl.reportValidity();
          else f.reportValidity();
        },150);
        return;
      }
      if(!f.reportValidity())return;
      const isWifiConnect=action.endsWith('/connect_wifi')||action==='/connect_wifi';
      const confirmText=f.dataset.confirm;
      if(confirmText&&!confirm(confirmText)){
        return;
      }
      setBusy(true,isWifiConnect?'Đang gửi cấu hình WiFi...':'Đang gửi...');
      try{
        const r=await fetch(actionUrl(action),{method:'POST',body:new FormData(f)});
        const text=await r.text();
        let display=text;
        try{const data=JSON.parse(text);display=data.message||JSON.stringify(data,null,2);}catch(_){}
        if(!r.ok)throw new Error(display||('HTTP '+r.status));
        setBusy(false,`<pre>${esc(display)}</pre>`);
        showModal(display);
        if(action.includes('littlefs_'))setTimeout(renderLittleFs,300);
      }catch(err){
        const errText=String(err).replace(/^Error:\s*/,'');
        const t=isWifiConnect&&errText.includes('Không thể tải dữ liệu')?wifiReconnectMessage():errText;
        setBusy(false,`<pre>${esc(t)}</pre>`);
        showModal(t);
      }
    });
  });
}

function bindForms(){
  document.querySelectorAll('[data-bs-toggle="tab"]').forEach(tab=>tab.addEventListener('click',()=>{
    document.querySelectorAll('[data-bs-toggle="tab"]').forEach(x=>x.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(x=>x.classList.remove('show','active'));
    tab.classList.add('active');
    document.querySelector(tab.dataset.bsTarget)?.classList.add('show','active');
    if(tab.dataset.bsTarget==='#cfgLed')refreshLedControl();
    if(tab.dataset.bsTarget==='#cfgBtControl')window.refreshBtInfo();
  }));
  document.querySelectorAll('input[type=color][data-sync]').forEach(p=>{const t=document.querySelector(`input[name="${p.dataset.sync}"]`);if(t){p.addEventListener('input',()=>t.value=p.value.toUpperCase());t.addEventListener('input',()=>{if(/^#[0-9a-fA-F]{6}$/.test(t.value))p.value=t.value;});}});
  bindPostForms();
  const ttsInput=document.getElementById('ttsTextInput');
  const ttsCount=document.getElementById('ttsByteCount');
  if(ttsInput&&ttsCount){
    const updateTtsCount=()=>{const bytes=new TextEncoder().encode(ttsInput.value).length;const invalid=bytes>240;ttsCount.textContent=`${bytes} / 240 byte UTF-8`;ttsCount.classList.toggle('text-danger',invalid);ttsCount.classList.toggle('text-muted',!invalid);ttsInput.setCustomValidity(invalid?'Nội dung TTS vượt quá 240 byte UTF-8':'');};
    ttsInput.addEventListener('input',updateTtsCount);updateTtsCount();
  }
  const gpioFields=['startupmode','leden','btnen','inputmode','btnlevel','pled','mbclk','mws','mdin','dbclk','dlrc','ddout','bmic','bup','bdn','bwake','rclk','rdt','rsw','btsl_bclk','btsl_ws','btsl_din','btsl_tx','btsl_rx'];
  gpioFields.forEach(n=>{const el=document.querySelector(`[name=${n}]`);if(el){el.addEventListener('input',()=>{updateInputModeUi();validateGpioUi();});el.addEventListener('change',()=>{updateInputModeUi();validateGpioUi();});}});
  updateInputModeUi();validateGpioUi();
  const hwSelect=document.querySelector('[name=hotword_mode]');
  if(hwSelect)hwSelect.addEventListener('change',updateHotwordModeUi);
  updateHotwordModeUi();
  document.getElementById('refreshBtBtn')?.addEventListener('click',()=>window.refreshBtInfo());
  document.getElementById('refreshLedControlBtn')?.addEventListener('click',()=>refreshLedControl(true));
  document.getElementById('ledPowerBtn')?.addEventListener('click',toggleLedControl);
  document.getElementById('ledControlColor')?.addEventListener('input',()=>{
    const effect=document.getElementById('ledControlEffect');if(effect)effect.value='solid';
    scheduleLedControlUpdate();
  });
  document.getElementById('ledControlBrightness')?.addEventListener('input',e=>{
    document.getElementById('ledControlBrightnessValue').textContent=e.target.value;
    scheduleLedControlUpdate();
  });
  document.getElementById('ledControlEffect')?.addEventListener('change',scheduleLedControlUpdate);
  document.getElementById('checkUpdateBtn').addEventListener('click',()=>checkUpdate(false));
  document.getElementById('scanWifiBtn').addEventListener('click',scanWifi);
}

function updateHtml(r){let h='<div class="list-group mb-3">';h+=`<div class="list-group-item"><b>Thiết bị:</b> ${esc(r.chip_target)}</div>`;h+=`<div class="list-group-item"><b>Phiên bản hiện tại:</b> ${esc(r.current_build_date)}</div>`;if(r.remote_build_date)h+=`<div class="list-group-item"><b>Phiên bản trên GitHub:</b> ${esc(r.remote_build_date)}</div>`;h+=`<div class="list-group-item"><b>Trạng thái:</b> <span class="${r.success?(r.has_new_version?'text-danger':'text-success'):'text-danger'}">${esc(r.message||'')}</span></div>`;if(r.description)h+=`<div class="list-group-item"><b>Mô tả:</b> ${esc(r.description)}</div>`;if(r.error)h+=`<div class="list-group-item"><b>Lỗi:</b> ${esc(r.error)}</div>`;h+='</div>';if(r.success&&r.has_new_version){h+=`<a class="btn btn-danger me-2 mb-2" href="${esc(r.bin_url)}" target="_blank" download>Tải xuống Firmware mới</a>`;if(r.littlefs_bin_url)h+=`<a class="btn btn-warning mb-2" href="${esc(r.littlefs_bin_url)}" target="_blank" download>Tải xuống LittleFS mới</a>`;}return h;}
async function fetchUpdateJson(url){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),10000);try{const separator=url.includes('?')?'&':'?';const response=await fetch(url+separator+'_t='+Date.now(),{cache:'no-store',signal:controller.signal});if(!response.ok)throw new Error('HTTP '+response.status);const data=await response.json();if(!data||!String(data.build_date||'').trim())throw new Error('Version.json thiếu build_date');return data;}finally{clearTimeout(timer);}}
async function checkUpdate(auto=false){if(!auto)setBusy(true,'Đang kiểm tra cập nhật bằng trình duyệt...');try{const update=state.update||{};const urls=[update.version_url,update.version_fallback_url].filter((url,index,list)=>url&&list.indexOf(url)===index);if(!urls.length)throw new Error('Thiếu URL Version.json trong trạng thái WebUI');let remote=null;let lastError=null;for(const url of urls){try{remote=await fetchUpdateJson(url);break;}catch(err){lastError=err;}}if(!remote)throw lastError||new Error('Không tải được Version.json');const current=String(state.status.version||'');const latest=String(remote.build_date||'').trim();const data={success:true,chip_target:state.status.chip_target,current_build_date:current,remote_build_date:latest,has_new_version:latest!==current,message:latest!==current?'Có phiên bản mới':'Thiết bị đang dùng phiên bản mới nhất',description:String(remote.description||''),bin_url:update.bin_url||'',littlefs_bin_url:update.littlefs_bin_url||''};const h=updateHtml(data);if(!auto){setBusy(false,h);showModalHtml(h);}}catch(err){const result={success:false,chip_target:state.status.chip_target,current_build_date:state.status.version,message:'Không kiểm tra được phiên bản mới',error:String(err)};const h=updateHtml(result);if(!auto){setBusy(false,h);showModalHtml(h);}}}
let ledControlState=null;
let ledControlTimer=null;
let ledControlRequest=0;
function renderLedControlState(data){
  ledControlState=data;
  const supported=data?.supported===true;
  ['ledPowerBtn','ledControlColor','ledControlBrightness','ledControlEffect'].forEach(id=>{const el=document.getElementById(id);if(el)el.disabled=!supported;});
  const stateLabel=document.getElementById('ledControlState');
  const power=document.getElementById('ledPowerBtn');
  if(stateLabel)stateLabel.textContent=supported?(data.on?'LED đang bật':'LED đang tắt'):'LED chưa sẵn sàng. Bật LED trong cấu hình và kiểm tra GPIO.';
  if(power){power.innerHTML=data?.on?'<i class="bi bi-lightbulb-off"></i> Tắt LED':'<i class="bi bi-lightbulb"></i> Bật LED';power.classList.toggle('btn-danger',!!data?.on);power.classList.toggle('btn-success',!data?.on);}
  const color=document.getElementById('ledControlColor');
  if(color&&Array.isArray(data?.rgb_color)&&data.rgb_color.length===3)color.value='#'+data.rgb_color.map(v=>Number(v).toString(16).padStart(2,'0')).join('').toUpperCase();
  const brightness=document.getElementById('ledControlBrightness');
  if(brightness&&Number.isInteger(data?.brightness)){brightness.value=String(data.brightness);document.getElementById('ledControlBrightnessValue').textContent=String(data.brightness);}
  const effect=document.getElementById('ledControlEffect');
  if(effect&&data?.effect){
    const options=data.effects&&typeof data.effects==='object'?data.effects:{solid:'Solid',breathe:'Breathe',pulse:'Pulse',color_loop:'Color Loop',rainbow:'Rainbow',color_wipe:'Color Wipe',chase:'Chase',theater_chase:'Theater Chase',twinkle:'Twinkle',sparkle:'Sparkle',scanner:'Scanner',fire:'Fire',candle:'Candle',strobe:'Strobe'};
    effect.innerHTML=Object.entries(options).map(([key,label])=>`<option value="${esc(key)}">${esc(label)}</option>`).join('');
    effect.value=data.effect;
  }
}
function setLedControlMessage(message,isError=false){
  const box=document.getElementById('ledControlStatus');if(!box)return;
  box.textContent=message;box.classList.toggle('text-danger',isError);box.classList.toggle('text-primary',!isError);
}
async function refreshLedControl(showMessage=false){
  const request=++ledControlRequest;
  if(showMessage)setLedControlMessage('Đang đọc trạng thái LED...');
  try{
    const response=await fetch('/api/led',{cache:'no-store'});
    const data=await response.json();
    if(!response.ok)throw new Error(data.message||`HTTP ${response.status}`);
    if(request!==ledControlRequest)return;
    renderLedControlState(data);
    if(showMessage)setLedControlMessage(data.supported?'Đã cập nhật trạng thái LED.':'LED chưa sẵn sàng để điều khiển.',!data.supported);
  }catch(error){if(request===ledControlRequest)setLedControlMessage(`Không đọc được trạng thái LED: ${error.message||error}`,true);}
}
function ledControlPayload(action='set'){
  const color=document.getElementById('ledControlColor')?.value||'#FFB464';
  const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  return {action,on:action==='turn_on'?true:action==='turn_off'?false:ledControlState?.on===true,rgb_color:rgb,brightness:Number(document.getElementById('ledControlBrightness')?.value||255),effect:document.getElementById('ledControlEffect')?.value||'solid'};
}
async function sendLedControl(action='set'){
  if(!ledControlState?.supported){setLedControlMessage('LED chưa sẵn sàng. Kiểm tra cấu hình LED và GPIO.',true);return;}
  const request=++ledControlRequest;
  try{
    const response=await fetch('/api/led',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(ledControlPayload(action))});
    const data=await response.json();
    if(!response.ok)throw new Error(data.message||`HTTP ${response.status}`);
    if(request!==ledControlRequest)return;
    renderLedControlState(data);setLedControlMessage('Đã gửi lệnh điều khiển LED.');
  }catch(error){if(request===ledControlRequest)setLedControlMessage(`Không điều khiển được LED: ${error.message||error}`,true);}
}
function scheduleLedControlUpdate(){
  ledControlRequest++;
  if(ledControlTimer)clearTimeout(ledControlTimer);
  ledControlTimer=setTimeout(()=>{ledControlTimer=null;sendLedControl('set');},500);
}
function toggleLedControl(){
  if(ledControlTimer){clearTimeout(ledControlTimer);ledControlTimer=null;}
  sendLedControl(ledControlState?.on?'turn_off':'turn_on');
}

async function scanWifi(){const box=document.getElementById('wifiScanResult');box.innerHTML='<span class="text-primary">Đang tìm kiếm mạng Wifi...</span>';try{const r=await fetch('/scan_wifi',{cache:'no-store'});const data=await r.json();if(data.scanning){setTimeout(scanWifi,1200);return;}if(!data.success)throw new Error(data.message||'Tìm kiếm mạng wifi thất bại');let h='<div class="list-group">';data.networks.forEach(n=>{h+=`<button type="button" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center" data-ssid="${esc(n.ssid)}"><span>${esc(n.ssid||'(hidden)')}</span><small>${n.rssi} dBm ${esc(n.encryption||'')}</small></button>`;});h+='</div>';box.innerHTML=h;box.querySelectorAll('button[data-ssid]').forEach(b=>b.addEventListener('click',()=>{document.getElementById('wifiSsid').value=b.dataset.ssid;}));}catch(err){box.innerHTML=`<span class="text-danger">${esc(String(err))}</span>`;}}

async function boot(){
  // Chan double-init khi script bi nap lai/chen trung: moi lan boot tao mot JSON
  // trang thai kha lon tren heap ESP32 va mot ket noi TCP rieng.
  if(bootInProgress)return;
  bootInProgress=true;
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),8000);
  try{
    let r=await fetch('/api/webui_state',{cache:'no-store',signal:controller.signal});
    if(r.status===404) r=await fetch('/webui_state',{cache:'no-store',signal:controller.signal});
    const text=await r.text();
    if(!r.ok){let detail='HTTP '+r.status;try{detail=JSON.parse(text).message||detail;}catch(_){}throw new Error(detail);}
    try{state=JSON.parse(text);}catch(e){throw new Error('Phản hồi trạng thái WebUI không phải JSON hợp lệ hoặc bị cắt giữa chừng ('+text.length+' ký tự). Vui lòng tải lại trang.');}
    if(!state||!state.success||!state.config||!state.config.server||!state.status)throw new Error('API WebUI trả về dữ liệu trạng thái không đầy đủ. Vui lòng tải lại trang.');
    loadServerAssets(state.config.server.host);
    renderStatus();renderConfig();renderActions();bindForms();
    document.getElementById('actionsMount').insertAdjacentHTML('afterend','<div id="littlefsMount"></div>');
    renderLittleFsPlaceholder();
    setBusy(false,'Giao diện cấu hình WebUI đã sẵn sàng');
    // Chỉ mở TLS khi người dùng yêu cầu kiểm tra cập nhật. Thiết bị có thể không còn
    // khối heap liên tục đủ lớn nếu WebSocket, MQTT và phản hồi WebUI cùng chạy.
    // Người dùng vẫn có thể kiểm tra bằng nút "Kiểm tra cập nhật".
  }catch(err){
    setBusy(false,`<span class="text-danger">Không tải được trạng thái dữ liệu WebUI: ${esc(err.message||err)}</span> <button type="button" id="retryBootBtn" class="btn btn-outline-primary btn-sm">Thử lại</button>`);
    document.getElementById('retryBootBtn').addEventListener('click',()=>boot(),{once:true});
  }finally{
    clearTimeout(timer);
    bootInProgress=false;
  }
}
window.saveHotwordSensitivity = async function(id, restore = false) {
  const editor = document.getElementById(`hwSensitivity-${id}`);
  if (!editor) return;
  const cutoff = editor.querySelector('[data-cutoff]');
  const windowField = editor.querySelector('[data-window]');
  const result = editor.querySelector('[data-result]');
  if (!restore && (!cutoff.value || !windowField.value || !cutoff.reportValidity() || !windowField.reportValidity())) {
    result.textContent = 'Nhập ngưỡng từ 0.000001 đến 1 và cửa sổ từ 1 đến 255.';
    return;
  }
  const buttons = editor.querySelectorAll('button');
  buttons.forEach(button => button.disabled = true);
  result.textContent = 'Đang lưu…';
  try {
    const body = new URLSearchParams({id: String(id)});
    if (restore) {
      body.set('reset', '1');
    } else {
      body.set('probability_cutoff', cutoff.value);
      body.set('sliding_window_size', windowField.value);
    }
    const response = await fetch('/hotword_sensitivity', {method: 'POST', body});
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'Không lưu được độ nhạy.');
    cutoff.value = data.probability_cutoff;
    windowField.value = data.sliding_window_size;
    const original = `Thông số gốc: ${data.default_probability_cutoff} / ${data.default_sliding_window_size}`;
    result.textContent = `${restore ? 'Đã khôi phục mặc định.' : 'Đã lưu và áp dụng.'} ${original}`;
  } catch (err) {
    result.textContent = err.message;
  } finally {
    buttons.forEach(button => button.disabled = false);
  }
};

window.uploadCustomHotword = async function(e) {
  if (e) e.preventDefault();
  const fileInput = document.getElementById('hwFileInput');
  const manifestInput = document.getElementById('hwManifestInput');
  const nameInput = document.getElementById('hwNameInput');
  const btn = document.getElementById('hwUploadBtn');
  if (!fileInput || !fileInput.files.length) {
    alert("Vui lòng chọn tệp mô hình.");
    return false;
  }
  const file = fileInput.files[0];
  const suffix = manifestInput ? '.tflite' : '.bin';
  if (!file.name.toLowerCase().endsWith(suffix)) {
    alert(`Vui lòng chọn tệp mô hình ${suffix}.`);
    return false;
  }
  const name = nameInput?.value.trim() || '';

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Đang nạp...';
  }

  try {
    const fd = new FormData();
    let uploadUrl = '/upload_hotword';
    if (manifestInput) {
      const manifest = manifestInput.files[0];
      if (!manifest || !manifest.name.toLowerCase().endsWith('.json') || manifest.size > 2048) {
        throw new Error('Chọn manifest .json đi kèm model (tối đa 2 KiB).');
      }
      if (file.size > 256 * 1024) throw new Error('Model vượt quá 256 KiB.');
      const metadata = JSON.parse(await manifest.text());
      if (metadata?.type !== 'micro' || metadata.version !== 2) {
        throw new Error('Manifest phải thuộc microWakeWord v2.');
      }
      if (name) metadata.wake_word = name;
      const encoder = new TextEncoder();
      if (encoder.encode(file.name).length > 127) throw new Error('Tên tệp model vượt quá 127 byte.');
      metadata.original_model_filename = file.name;
      const json = encoder.encode(JSON.stringify(metadata));
      if (json.length > 2048) throw new Error('Manifest vượt quá 2 KiB.');
      const prefix = new DataView(new ArrayBuffer(4));
      prefix.setUint32(0, json.length, true);
      fd.append('file', new Blob([prefix.buffer, json, file]), 'microwakeword.model');
    } else {
      fd.append('file', file, file.name);
      if (name) uploadUrl += `?name=${encodeURIComponent(name)}`;
    }
    const res = await fetch(uploadUrl, {
      method: 'POST',
      body: fd
    });
    const data = await res.json();
    if (res.ok && data.success) {
      alert("Nạp hotword tùy chỉnh thành công! Trang sẽ được làm mới.");
      location.reload();
    } else {
      alert("Lỗi nạp hotword: " + (data.message || "Không xác định"));
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-upload"></i> Nạp Hotword';
      }
    }
  } catch (err) {
    alert("Lỗi khi tải lên: " + err.message);
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="bi bi-upload"></i> Nạp Hotword';
    }
  }
  return false;
};

window.deleteCustomHotword = async function(slot, name) {
  if (!confirm(`Bạn có chắc chắn muốn xóa hotword tùy chỉnh "${name}" không?\n(Lưu ý: Chỉ hotword do người dùng tải lên mới có thể xóa)`)) {
    return;
  }
  try {
    const params = new URLSearchParams();
    params.append('slot', slot);
    const res = await fetch('/delete_hotword', {
      method: 'POST',
      body: params
    });
    const data = await res.json();
    if (res.ok && data.success) {
      alert("Đã xóa hotword tùy chỉnh thành công!");
      location.reload();
    } else {
      alert("Lỗi khi xóa: " + (data.message || "Không xác định"));
    }
  } catch (err) {
    alert("Lỗi kết nối: " + err.message);
  }
};

window.sendBtCommand = async function(action) {
  const msgEl = document.getElementById('btControlMsg');
  if (msgEl) msgEl.textContent = `Đang gửi lệnh ${action}...`;
  try {
    const params = new URLSearchParams();
    params.append('action', action);
    const res = await fetch('/api/bt/cmd', {
      method: 'POST',
      headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: params
    });
    const data = await res.json();
    if (msgEl) {
      msgEl.textContent = data.message || `Lệnh ${action} đã thực hiện.`;
      setTimeout(() => { if (msgEl) msgEl.textContent = ''; }, 3000);
    }
    setTimeout(window.refreshBtInfo, 500);
  } catch (err) {
    if (msgEl) msgEl.textContent = `Lỗi gửi lệnh: ${err.message}`;
  }
};

window.refreshBtInfo = async function() {
  try {
    const res = await fetch('/VBot_Client_Info');
    const data = await res.json();
    if (data && data.bluetooth_slave) {
      const bt = data.bluetooth_slave;
      const statusBadge = document.getElementById('btStatusBadge');
      const trackTitle = document.getElementById('btTrackTitle');
      const trackArtist = document.getElementById('btTrackArtist');
      const trackAlbum = document.getElementById('btTrackAlbum');
      const devName = document.getElementById('btDeviceName');
      const peerDev = document.getElementById('btPeerDevice');
      
      if (statusBadge) {
        if (bt.status === 'PLAYING') {
          statusBadge.className = 'badge bg-success';
          statusBadge.textContent = 'Đang phát nhạc';
        } else if (bt.status === 'PAUSED') {
          statusBadge.className = 'badge bg-warning text-dark';
          statusBadge.textContent = 'Tạm dừng';
        } else if (bt.connected) {
          statusBadge.className = 'badge bg-info text-dark';
          statusBadge.textContent = 'Đã kết nối';
        } else {
          statusBadge.className = 'badge bg-secondary';
          statusBadge.textContent = 'Chưa kết nối';
        }
      }
      if (trackTitle) trackTitle.textContent = bt.title || '--';
      if (trackArtist) trackArtist.textContent = bt.artist || '--';
      if (trackAlbum) trackAlbum.textContent = bt.album || '--';
      if (devName) devName.textContent = bt.name || '--';
      if (peerDev) {
        if (bt.peer_device && bt.peer_device.length > 0) {
          peerDev.className = 'badge bg-success';
          peerDev.textContent = bt.peer_device;
        } else if (bt.connected) {
          peerDev.className = 'badge bg-info text-dark';
          peerDev.textContent = 'Thiết bị Bluetooth (Không rõ tên)';
        } else {
          peerDev.className = 'badge bg-secondary';
          peerDev.textContent = 'Chưa có thiết bị nào';
        }
      }
    }
  } catch (e) {}
};

// Tự động làm mới thông tin Bluetooth khi mở tab
setInterval(() => {
  const tab = document.getElementById('cfgBtControl');
  if (tab && tab.classList.contains('active')) {
    window.refreshBtInfo();
  }
}, 2500);

window.loadBtSlavePins = async function() {
  const msg = document.getElementById('btSlavePinsMsg');
  if (msg) msg.innerHTML = '<span class="text-muted"><span class="spinner-border spinner-border-sm"></span> Đang đọc cấu hình chân từ ESP32 thường...</span>';
  try {
    const res = await fetch('/api/bt/pins');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const d = await res.json();
    if (d.bclk !== undefined) document.getElementById('btPinBclk').value = d.bclk;
    if (d.ws !== undefined)   document.getElementById('btPinWs').value = d.ws;
    if (d.dout !== undefined) document.getElementById('btPinDout').value = d.dout;
    if (d.rx !== undefined)   document.getElementById('btPinRx').value = d.rx;
    if (d.tx !== undefined)   document.getElementById('btPinTx').value = d.tx;
    if (d.btn1 !== undefined) document.getElementById('btPinBtn1').value = d.btn1;
    if (d.btn2 !== undefined) document.getElementById('btPinBtn2').value = d.btn2;
    if (d.btn3 !== undefined) document.getElementById('btPinBtn3').value = d.btn3;
    if (d.btn4 !== undefined) document.getElementById('btPinBtn4').value = d.btn4;
    if (msg) {
      msg.innerHTML = d.loaded 
        ? '<span class="text-success"><i class="bi bi-check-circle"></i> Đã tải cấu hình chân từ ESP32 thường thành công!</span>' 
        : '<span class="text-warning"><i class="bi bi-exclamation-triangle"></i> Đang hiển thị cấu hình chân mặc định. Bấm "Lưu" để đồng bộ sang ESP32 thường.</span>';
    }
  } catch(e) {
    if (msg) msg.innerHTML = '<span class="text-danger">Lỗi khi tải cấu hình chân: ' + e.message + '</span>';
  }
};

window.saveBtSlavePins = async function() {
  const msg = document.getElementById('btSlavePinsMsg');
  const bclk = parseInt(document.getElementById('btPinBclk').value);
  const ws = parseInt(document.getElementById('btPinWs').value);
  const dout = parseInt(document.getElementById('btPinDout').value);
  const rx = parseInt(document.getElementById('btPinRx').value);
  const tx = parseInt(document.getElementById('btPinTx').value);
  const btn1 = parseInt(document.getElementById('btPinBtn1').value);
  const btn2 = parseInt(document.getElementById('btPinBtn2').value);
  const btn3 = parseInt(document.getElementById('btPinBtn3').value);
  const btn4 = parseInt(document.getElementById('btPinBtn4').value);

  const forbiddenFlash = [6, 7, 8, 9, 10, 11];
  const allPins = [bclk, ws, dout, rx, tx, btn1, btn2, btn3, btn4];
  for (const p of allPins) {
    if (forbiddenFlash.includes(p)) {
      alert('Lỗi: GPIO ' + p + ' thuộc bộ nhớ SPI Flash nội bộ của ESP32 thường, không thể sử dụng!');
      return;
    }
  }
  const inputOnly = [34, 35, 36, 39];
  const btnPins = [btn1, btn2, btn3, btn4];
  for (const p of btnPins) {
    if (inputOnly.includes(p)) {
      alert('Lỗi: Nút bấm không thể dùng GPIO ' + p + ' vì là chân Input-only không có trở kéo lên nội INPUT_PULLUP!');
      return;
    }
  }

  if (!confirm('Bạn có chắc muốn lưu cấu hình GPIO mới và khởi động lại ESP32 thường?')) return;

  if (msg) msg.innerHTML = '<span class="text-muted"><span class="spinner-border spinner-border-sm"></span> Đang gửi cấu hình sang ESP32 thường...</span>';
  try {
    const body = new URLSearchParams();
    body.append('bclk', bclk);
    body.append('ws', ws);
    body.append('dout', dout);
    body.append('rx', rx);
    body.append('tx', tx);
    body.append('btn1', btn1);
    body.append('btn2', btn2);
    body.append('btn3', btn3);
    body.append('btn4', btn4);

    const res = await fetch('/api/bt/pins', {
      method: 'POST',
      headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: body.toString()
    });
    const d = await res.json();
    if (d.success) {
      if (msg) msg.innerHTML = '<span class="text-success"><i class="bi bi-check-circle"></i> ' + d.message + '</span>';
      alert('Đã gửi cấu hình thành công! ESP32 thường đang tự khởi động lại để áp dụng các chân GPIO mới.');
    } else {
      if (msg) msg.innerHTML = '<span class="text-danger">Lỗi: ' + d.message + '</span>';
    }
  } catch(e) {
    if (msg) msg.innerHTML = '<span class="text-danger">Lỗi kết nối: ' + e.message + '</span>';
  }
};

window.resetBtSlavePins = async function() {
  if (!confirm('Khôi phục toàn bộ GPIO của ESP32 thường về mặc định ban đầu?')) return;
  const msg = document.getElementById('btSlavePinsMsg');
  if (msg) msg.innerHTML = '<span class="text-muted"><span class="spinner-border spinner-border-sm"></span> Đang gửi lệnh khôi phục mặc định...</span>';
  try {
    const res = await fetch('/api/bt/pins', {
      method: 'POST',
      headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: 'action=reset'
    });
    const d = await res.json();
    document.getElementById('btPinBclk').value = 26;
    document.getElementById('btPinWs').value = 25;
    document.getElementById('btPinDout').value = 22;
    document.getElementById('btPinRx').value = 16;
    document.getElementById('btPinTx').value = 17;
    document.getElementById('btPinBtn1').value = 32;
    document.getElementById('btPinBtn2').value = 33;
    document.getElementById('btPinBtn3').value = 27;
    document.getElementById('btPinBtn4').value = 13;
    if (msg) msg.innerHTML = '<span class="text-success"><i class="bi bi-check-circle"></i> ' + d.message + '</span>';
  } catch(e) {
    if (msg) msg.innerHTML = '<span class="text-danger">Lỗi: ' + e.message + '</span>';
  }
};

document.addEventListener('click', (e) => {
  if (e.target && (e.target.id === 'tabBtSlaveGpioBtn' || e.target.closest('#tabBtSlaveGpioBtn'))) {
    window.loadBtSlavePins();
  }
});

window.loadCrashHistory = async function() {
  const box = document.getElementById('crashDiagBox');
  if (!box) return;
  box.innerHTML = '<span class="text-muted">Đang đọc dữ liệu Coredump từ Flash...</span>';
  try {
    const res = await fetch('/api/coredump?_t=' + Date.now(), { cache: 'no-store' });
    const d = await res.json();
    let html = `<div class="mb-2"><strong>Lý do khởi động hiện tại:</strong> <code>${esc(d.reset_reason || 'N/A')}</code>${d.device_time ? ` · <strong>Giờ thiết bị:</strong> <code>${esc(d.device_time)}</code>` : ''} · <strong>Flash Coredump:</strong> ${d.present ? '<span class="badge bg-danger">Có bản ghi crash</span>' : '<span class="badge bg-success">Sạch (không có crash)</span>'}</div>`;
    if (d.present) {
      const bt = Array.isArray(d.backtrace) ? d.backtrace.join(' → ') : '';
      html += `<div class="alert alert-danger py-2 px-3 mb-2"><div><strong>Flash Coredump gần nhất:</strong> Task <code>${esc(d.task || '?')}</code> · Cause <code>${esc(d.exc_cause)}</code> · PC <code>${esc(d.exc_pc || '')}</code> · VAddr <code>${esc(d.exc_vaddr || '')}</code> · SHA <code>${esc(d.app_elf_sha256 || '')}</code></div>${bt ? `<div class="mt-1"><strong>Backtrace:</strong> <code>${esc(bt)}</code></div>` : ''}</div>`;
    }
    const list = Array.isArray(d.history) ? d.history : [];
    if (list.length) {
      const rows = list.map((item, idx) => {
        const bt = Array.isArray(item.backtrace) ? item.backtrace.slice(0, 6).join(' ') : '';
        const detail = item.present
          ? `Task <code>${esc(item.task || '?')}</code> · Cause <code>${esc(item.exc_cause)}</code> · PC <code>${esc(item.exc_pc || '')}</code>${bt ? `<br><small>BT: <code>${esc(bt)}</code></small>` : ''}`
          : (item.reset_reason === 'BROWNOUT' ? 'Sụt áp nguồn (Hardware Brownout)' : 'Không có coredump');
        const ts = item.time ? `<code>${esc(item.time)}</code>` : '<span class="text-muted">Chưa có NTP</span>';
        return `<tr><td>#${idx + 1}</td><td>${ts}</td><td><code>${esc(item.reset_reason || '?')}</code></td><td>${esc(item.version || '')}</td><td>${detail}</td></tr>`;
      }).join('');
      html += `<div class="table-responsive"><table class="table table-sm table-bordered mb-0"><thead><tr><th>#</th><th>Thời gian (UTC+7)</th><th>Lý do</th><th>Phiên bản</th><th>Chi tiết</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    } else {
      html += '<div class="text-success">Chưa ghi nhận lần khởi động bất thường nào trong lịch sử.</div>';
    }
    box.innerHTML = html;
  } catch (err) {
    box.innerHTML = `<span class="text-danger">Lỗi đọc /api/coredump: ${esc(String(err))}</span>`;
  }
};

window.eraseCrashHistory = async function() {
  if (!confirm('Xóa bản ghi Coredump trong Flash và toàn bộ lịch sử sự cố?')) return;
  const box = document.getElementById('crashDiagBox');
  if (box) box.innerHTML = '<span class="text-muted">Đang xóa...</span>';
  try {
    const res = await fetch('/api/coredump/erase', { method: 'POST' });
    const d = await res.json();
    if (box) box.innerHTML = `<span class="${d.success ? 'text-success' : 'text-danger'}">${esc(d.message || 'Đã xử lý')}</span>`;
  } catch (err) {
    if (box) box.innerHTML = `<span class="text-danger">Lỗi xóa Coredump: ${esc(String(err))}</span>`;
  }
};

boot();
