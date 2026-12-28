#!/bin/sh
# Downloads the English speech-to-text model used for auto captions (about 105 MB).
set -e
cd "$(dirname "$0")/.."
[ -f model/tokens.txt ] && { echo "Model already here."; exit 0; }
N=sherpa-onnx-nemo-parakeet_tdt_transducer_110m-en-36000-int8
T=$(mktemp -d)
curl -fL -o "$T/m.tar.bz2" "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$N.tar.bz2"
tar xjf "$T/m.tar.bz2" -C "$T"
mkdir -p model
mv "$T/$N/"*.onnx "$T/$N/tokens.txt" model/
rm -rf "$T"
echo "Captions model ready."
