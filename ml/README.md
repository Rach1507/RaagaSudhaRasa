# ml/

Python pipeline for Block 3 (raga suggestion from audio): pitch → tonic →
histogram → k-NN. Not used yet by Blocks 1–2; this directory is just getting
its environment and training data ready early (Block 1k) so Day 3 has
something to work with.

## Setup

```
cd ml
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

## Dataset

`download_saraga.py` fetches the Saraga Carnatic Music dataset subset via
[mirdata](https://mirdata.readthedocs.io/) (the dataset's own maintained
loader — handles the real download/checksums). Expect several GB and a
while to complete; safe to re-run, mirdata skips files it already has.

```
python3 download_saraga.py
```
