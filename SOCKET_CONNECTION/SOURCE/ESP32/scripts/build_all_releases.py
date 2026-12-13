"""Build the three N16R8 firmware and LittleFS images locally."""

import argparse
import subprocess
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parents[1]
ENVIRONMENTS = (
    "esp32s3-n16r8-microwakeword",
    "esp32s3-n16r8-wakenet",
    "esp32s3-n16r8",
)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pio", default="pio", help="PlatformIO executable")
    args = parser.parse_args()

    for environment in ENVIRONMENTS:
        command = [args.pio, "run", "-e", environment]
        subprocess.run(command, cwd=PROJECT_DIR, check=True)
        subprocess.run([*command, "-t", "buildfs"], cwd=PROJECT_DIR, check=True)
        print(f"Images: .pio/build/{environment}")


if __name__ == "__main__":
    main()
