from scheduler import plan_shifts

# Made-up example team.
EMPLOYEES = ["Ada", "Can", "Deniz", "Ece", "Mert", "Zeynep"]
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
NEEDED = {"Morning": 2, "Evening": 1, "Night": 1}
DAYS_OFF = {
    ("Ada", "Sat"), ("Ada", "Sun"),
    ("Can", "Wed"),
    ("Deniz", "Sat"),
    ("Ece", "Mon"), ("Ece", "Tue"),
    ("Mert", "Sat"),
    ("Zeynep", "Fri"),
}


def main():
    result = plan_shifts(EMPLOYEES, DAYS, NEEDED, DAYS_OFF, min_shifts=4, max_shifts=5, max_nights=2)
    if result is None:
        print("No schedule can follow all the rules.")
        return

    schedule, refused = result
    print(" " * 8 + "".join(f"{day:<9}" for day in DAYS))
    for employee in EMPLOYEES:
        print(f"{employee:<8}" + "".join(f"{schedule.get((employee, day), '-'):<9}" for day in DAYS))
    print(f"\nDays off granted: {len(DAYS_OFF) - len(refused)} of {len(DAYS_OFF)}")
    for employee, day in refused:
        print(f"Refused: {employee}, {day}")


if __name__ == "__main__":
    main()
