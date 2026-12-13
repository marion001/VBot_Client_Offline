import json
import math
import subprocess
from pathlib import Path

Import("env")

project = Path(env["PROJECT_DIR"])
build = Path(env.subst("$BUILD_DIR"))
build.mkdir(parents=True, exist_ok=True)

# Model IDs are stored in NVS. Keep this order stable, with the default first.
model_keys = ("e_cu", "chao_ban", "em_oi", "hey_vbot", "ok_vbot", "vbot_oi", "okay_nabu")
models_dir = project / "models" / "microwakeword"
definitions = ["#pragma once", ""]
entries = []
max_window = 0
for key in model_keys:
    manifest = models_dir / f"{key}.json"
    metadata = json.loads(manifest.read_text(encoding="utf-8"))
    if metadata.get("type") != "micro" or metadata.get("version") != 2:
        raise ValueError(f"{manifest}: expected a microWakeWord v2 manifest")
    settings = metadata["micro"]
    step = settings["feature_step_size"]
    window = settings["sliding_window_size"]
    cutoff = settings["probability_cutoff"]
    arena = settings["tensor_arena_size"]
    if not (type(step) is int and 1 <= step <= 30 and type(window) is int and 1 <= window <= 255
            and math.isfinite(cutoff) and 0 < cutoff <= 1
            and type(arena) is int and 1024 <= arena <= 1024 * 1024):
        raise ValueError(f"{manifest}: invalid microWakeWord settings")
    model_path = models_dir / metadata["model"]
    model = model_path.read_bytes()
    if model[4:8] != b"TFL3":
        raise ValueError(f"{model_path}: expected a TensorFlow Lite model")
    rows = [",".join(str(byte) for byte in model[i:i + 24]) for i in range(0, len(model), 24)]
    definitions.extend([
        f"alignas(16) constexpr unsigned char model_{key}[] = {{",
        ",\n".join(rows),
        "};",
    ])
    name = json.dumps(metadata["wake_word"], ensure_ascii=False)
    filename = json.dumps(model_path.name, ensure_ascii=False)
    entries.append(f'    {{"{key}", {name}, model_{key}, {arena}, {step}, {window}, {float(cutoff)}f, {filename}}},')
    max_window = max(max_window, window)

header = "\n".join(definitions + [
    "",
    f"constexpr size_t kMaxWindowSize = {max_window};",
    "constexpr MicroWakeWordModel kWakeModels[] = {",
    *entries,
    "};\n",
])
generated = build / "vbot_mww_model.h"
if not generated.exists() or generated.read_text(encoding="utf-8") != header:
    generated.write_text(header, encoding="utf-8")


def checkout(name, repository, tag, sparse=None):
    path = project / ".pio" / "mww-deps" / f"{name}-{tag}"
    if not (path / ".git").exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        command = ["git", "clone", "--depth", "1", "--branch", tag]
        if sparse:
            command += ["--filter=blob:none", "--sparse"]
        subprocess.run(command + [repository, str(path)], check=True)
    if sparse and not (path / sparse / "frontend.c").exists():
        subprocess.run(["git", "-C", str(path), "sparse-checkout", "set", sparse], check=True)
    return path


frontend_path = "tensorflow/lite/experimental/microfrontend/lib"
tflm = checkout("tflm", "https://github.com/espressif/esp-tflite-micro.git", "v1.3.1")
tensorflow = checkout("tensorflow", "https://github.com/tensorflow/tensorflow.git", "v2.15.0", frontend_path)
esp_nn = checkout("esp-nn", "https://github.com/espressif/esp-nn.git", "v1.1.1")
kissfft = tflm / "third_party/kissfft"
env.Append(CPPPATH=[str(path) for path in [
    build, tflm, tensorflow, kissfft, kissfft / "tools",
    tflm / "third_party/gemmlowp", tflm / "third_party/flatbuffers/include",
    tflm / "third_party/ruy", esp_nn / "include", esp_nn / "src/common",
]], CPPDEFINES=["TF_LITE_STATIC_MEMORY"])

env["VBOT_MWW_DEPS"] = (build, tflm, tensorflow / frontend_path, esp_nn, kissfft)
