# Portfolio

How should money be split between three funds to get the highest expected return without taking too much risk? The figures are made up, and this is a modelling exercise, not investment advice.

| Fund | Expected yearly return | Risk score (1-10) |
|---|---|---|
| S&P 500 ETF | 10% | 6 |
| Emerging markets | 14% | 8 |
| Bonds | 5% | 2 |

No fund may get more than half of the money, and the average risk score has a limit.

## Result

With a risk limit of 5.5, the best mix is expected to return **10.125%**. The program also tries other limits:

| Risk limit | Return | S&P 500 ETF | Emerging markets | Bonds |
|---|---|---|---|---|
| 3.5 | no mix follows the rules | | | |
| 4 | 7.500% | 50% | 0% | 50% |
| 4.5 | 8.500% | 25% | 25% | 50% |
| 5 | 9.500% | 0% | 50% | 50% |
| **5.5** | **10.125%** | 12.5% | 50% | 37.5% |
| 6 | 10.750% | 25% | 50% | 25% |
| 6.5 | 11.375% | 37.5% | 50% | 12.5% |
| 7 | 12.000% | 50% | 50% | 0% |
| 7.5 | 12.000% | 50% | 50% | 0% |

Each extra half point of risk adds 1 percentage point of return at first, but only 0.625 after a limit of 5. From there Emerging markets is at its maximum, so extra risk can only move money from Bonds to the S&P 500 ETF. Above 7, more risk brings nothing.

I first solved the 5.5 case with Excel Solver, which gives the same mix.

## How it works

This is a linear program. The decisions are the share of each fund. The shares add up to 100%, none is above 50%, and the average risk score stays within the limit. The GLOP solver from [Google OR-Tools](https://developers.google.com/optimization) finds the highest return.

The code is in [`portfolio.py`](portfolio.py).

## Run it

```bash
pip install -r ../requirements.txt
python main.py
python -m unittest
```

A linear program always has a best solution at a corner of the allowed region. The tests use this: they check every corner with exact fractions in 300 random cases and compare the return.

## Limits

Averaging risk scores ignores that funds can rise and fall together. The usual model measures risk with variance, which makes the problem quadratic instead of linear.
