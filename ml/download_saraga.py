"""Downloads the Saraga Carnatic Music dataset subset via mirdata.

mirdata is the maintained loader library for this dataset (published by the
MTG/CompMusic group) — it handles the real Zenodo download URLs and checksum
verification, so nothing here is a guessed link.
"""

import mirdata

dataset = mirdata.initialize("saraga_carnatic")
dataset.download()
dataset.validate()
