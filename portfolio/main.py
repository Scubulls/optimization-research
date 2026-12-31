from portfolio import best_mix

MAX_SHARE = 0.5
RISK_LIMITS = [3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5]

# Made-up example data: (expected yearly return, risk score from 1 to 10).
FUNDS = {
    "S&P 500 ETF": (0.10, 6),
    "Emerging markets": (0.14, 8),
    "Bonds": (0.05, 2),
}


def main():
    print(f"{'Risk limit':<12}{'Return':<10}" + "".join(f"{name:<18}" for name in FUNDS))
    for limit in RISK_LIMITS:
        result = best_mix(FUNDS, limit, MAX_SHARE)
        if result is None:
            print(f"{limit:<12}no mix follows the rules")
            continue
        gain, mix = result
        print(f"{limit:<12}{gain:<10.3%}" + "".join(f"{part:<18.1%}" for part in mix.values()))


if __name__ == "__main__":
    main()
