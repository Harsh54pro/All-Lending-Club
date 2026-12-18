# Data

The full raw data is **not stored in this repository**: the files are 180–375 MB each, above GitHub's 100 MB file limit.

| File | Size | Where to get it |
|---|---:|---|
| `accepted_2007_to_2018Q4.csv.gz` | 375 MB | [Kaggle: wordsforthewise/lending-club](https://www.kaggle.com/datasets/wordsforthewise/lending-club) |
| `rejected_2007_to_2018Q4.csv.gz` | 244 MB | same source |
| `accepted.parquet` | 335 MB | Parquet conversion of the accepted file ([Kaggle: harshdecipher/all-lending-club-loan-parquet-version](https://www.kaggle.com/datasets/harshdecipher/all-lending-club-loan-parquet-version)) |
| `rejected.parquet` | 182 MB | same Parquet dataset |
| `acceptance_sample.parquet` | 1.3 MB | **included here** |

`acceptance_sample.parquet` is the class-stratified sample used for the RQ1 acceptance model: 100,000 accepted and 200,000 rejected records (seed 42), with columns `loan_amount`, `dti`, `employment`, `year`, `accepted`, `weight`. The `weight` column restores the original accepted/rejected proportions.

To rerun the notebook locally, place the Parquet files in a `Raw_dataset/` folder (ignored by git) and point the `DATA_PATH` variables in the notebook at it. On Kaggle, attach the dataset above.
