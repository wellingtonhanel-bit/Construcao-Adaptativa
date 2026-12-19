#!/usr/bin/env bash
# Verificação em um emulador descartável do runner Linux.
set -euo pipefail
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
if [ ! -w /dev/kvm ]; then
  sudo setfacl -m "u:$(id -un):rw" /dev/kvm
fi
sdkmanager "emulator" "platform-tools" "system-images;android-33;google_apis;x86_64" > /tmp/android-tools.log
export ANDROID_USER_HOME="$HOME/.android"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
mkdir -p "$ANDROID_AVD_HOME"
echo no | avdmanager create avd --name VerticeTeste --package "system-images;android-33;google_apis;x86_64" --device pixel_5 --path "$ANDROID_AVD_HOME/VerticeTeste.avd"
avdmanager list avd
if [ ! -e "$ANDROID_AVD_HOME/VerticeTeste.ini" ]; then
 printf 'avd.ini.encoding=UTF-8\npath=%s\ntarget=android-33\n' "$ANDROID_AVD_HOME/VerticeTeste.avd" > "$ANDROID_AVD_HOME/VerticeTeste.ini"
fi
test -f "$ANDROID_AVD_HOME/VerticeTeste.avd/config.ini"
cat >> "$ANDROID_AVD_HOME/VerticeTeste.avd/config.ini" <<'END'
hw.lcd.height=1024
hw.lcd.width=512
hw.lcd.density=200
hw.ramSize=3072
hw.camera.back=none
hw.camera.front=none
END
emulator -list-avds
emulator @VerticeTeste -gpu swiftshader -feature -Vulkan -no-snapshot -no-window -no-audio -no-boot-anim -no-metrics -memory 3072 -cores 2 > /tmp/avd.log 2>&1 &
pid=$!
trap 'tail -20 /tmp/avd.log; kill "$pid" 2>/dev/null || true' EXIT
adb start-server
set -x
for i in $(seq 1 100); do
  if ! kill -0 "$pid"; then exit 1; fi
  if [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)" = "1" ]; then break; fi
  sleep 2
done
adb shell wm size 512x1024
adb shell wm density 200
adb shell input keyevent 82
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell settings put system screen_off_timeout 600000
adb shell svc wifi disable
adb shell svc data disable
adb install Vertice.apk
adb shell am start -W -n br.com.wellingtonhanel.vertice/.Vertice
sleep 11
# Fechar a orientação inicial de tela cheia no dispositivo descartável.
adb shell input tap 642 270
sleep 3
snap() {
 adb exec-out screencap -p > "$1.png"
 python3 - "$1" <<'PY'
import base64,sys,io
from PIL import Image
im=Image.open(sys.argv[1]+".png").convert('RGB')
print(im.size)
im.thumbnail((740,400))
b=io.BytesIO()
im.save(b,'JPEG',quality=54)
print('IMG_'+sys.argv[1]+'_'+base64.b64encode(b.getvalue()).decode()+'_ENDIMG')
assert im.width>im.height
PY
}
snap AndroidMenu
adb shell input tap 326 445
sleep 11
snap AndroidArena
echo 'Verificação de toque e pausa'
adb shell input tap 862 387
sleep 2
snap AndroidDisparo
adb shell input tap 964 43
sleep 3
snap AndroidPausa
adb shell logcat -d -s AndroidRuntime:E chromium:E | tail -18
adb shell pidof br.com.wellingtonhanel.vertice
python3 - <<'PY'
from PIL import Image,ImageChops,ImageStat
a=Image.open('AndroidMenu.png').convert('RGB')
b=Image.open('AndroidArena.png').convert('RGB')
c=Image.open('AndroidPausa.png').convert('RGB')
assert sum(ImageStat.Stat(ImageChops.difference(b,c)).mean)>25,'A pausa não abriu'
assert sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)>40,'A tela não mudou após o toque'
PY
