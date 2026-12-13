# The framework has configured compiler paths and SDK headers by this stage.
Import("env")

build, tflm, frontend_path, esp_nn, kissfft = env["VBOT_MWW_DEPS"]

runtime = env.Clone()
# The upstream ESP-NN kernels use GNU C++14 aggregate initializers.
runtime.ProcessUnFlags(["-std=gnu++2a", "-fexceptions"])
runtime.Replace(BUILD_UNFLAGS=[])
runtime.Append(CPPDEFINES=["ESP_NN", "CONFIG_NN_OPTIMIZED", "TF_LITE_DISABLE_X86_NEON"], CCFLAGS=["-O2", "-fno-unroll-loops"],
               CXXFLAGS=["-std=gnu++14", "-fno-exceptions", "-fno-rtti"])
lite = "tensorflow/lite/"
micro = lite + "micro/"
kernels = "assign_variable call_once concatenation logistic logistic_common pad pack quantize quantize_common read_variable reduce reduce_common reshape reshape_common split_v strided_slice strided_slice_common var_handle".split()
sources = [
    micro + name + ".cc" for name in (
        "debug_log flatbuffer_utils memory_helpers micro_allocation_info micro_allocator "
        "micro_context micro_interpreter_context micro_interpreter_graph micro_interpreter "
        "micro_log micro_op_resolver micro_profiler micro_resource_variable micro_time micro_utils system_setup"
    ).split()
]
sources += [micro + "kernels/" + name + ".cc" for name in kernels
            if (tflm / micro / "kernels" / (name + ".cc")).exists()]
sources += [micro + "kernels/" + name for name in (
    "kernel_util.cc conv_common.cc depthwise_conv_common.cc fully_connected_common.cc "
    "pooling_common.cc add_common.cc mul_common.cc esp_nn/*.cc"
).split()]
sources += [micro + name for name in ("arena_allocator/*.cc", "memory_planner/*.cc", "tflite_bridge/*.cc")]
sources += [lite + name for name in (
    "kernels/kernel_util.cc kernels/internal/common.cc kernels/internal/quantization_util.cc "
    "kernels/internal/portable_tensor_utils.cc kernels/internal/tensor_utils.cc "
    "kernels/internal/tensor_ctypes.cc kernels/internal/reference/portable_tensor_utils.cc "
    "core/c/common.cc core/api/error_reporter.cc core/api/flatbuffer_conversions.cc "
    "core/api/tensor_utils.cc schema/schema_utils.cc"
).split()]
tflm_lib = runtime.BuildLibrary(str(build / "mww-tflm"), str(tflm), ["+<" + source + ">" for source in sources])
nn_lib = runtime.BuildLibrary(str(build / "mww-nn"), str(esp_nn), [
    "+<src/*/*.c>", "+<src/*/*.S>", "-<src/convolution/esp_nn_conv_esp32p4.c>",
])
frontend = env.Clone()
frontend.Append(CPPDEFINES=[("FIXED_POINT", 16)], CCFLAGS=["-O2"])
frontend_lib = frontend.BuildLibrary(str(build / "mww-frontend"), str(frontend_path), [
    "+<*.c>", "+<*.cc>", "-<*_io.c>", "-<*main.c>", "-<*generator.c>",
])
# This Kiss FFT fork declares C++ linkage when included by the frontend.
fft = frontend.Clone()
fft.Append(CFLAGS=["-x", "c++"])
fft_lib = fft.BuildLibrary(str(build / "mww-fft"), str(kissfft), [
    "+<kiss_fft.c>", "+<tools/kiss_fftr.c>",
])

env.Append(LIBS=[tflm_lib, nn_lib, frontend_lib, fft_lib])
