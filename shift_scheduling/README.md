# Shift Scheduling

Six employees have to cover morning, evening and night shifts for a week. Who works when, if the rules must be followed and as many requested days off as possible should be granted? The team and its requests are made up for the example.

## Rules

- Every day needs two people in the morning, one in the evening and one at night.
- Nobody works more than one shift a day.
- Everyone gets at least 11 hours of rest between shifts, so a night shift is never followed by a morning or evening shift the next day.
- Everyone works four or five shifts a week, with at most two nights.

Requested days off are wishes rather than rules. The program refuses one only when it has to.

## Result

| | Mon | Tue | Wed | Thu | Fri | Sat | Sun |
|---|---|---|---|---|---|---|---|
| Ada | - | Morning | Morning | Evening | Night | - | - |
| Can | Morning | Evening | - | - | Morning | Night | Night |
| Deniz | Morning | Morning | Evening | Night | - | - | Morning |
| Ece | - | - | Night | - | Evening | Evening | Evening |
| Mert | Night | Night | - | Morning | Morning | **Morning** | - |
| Zeynep | Evening | - | Morning | Morning | - | Morning | Morning |

**7 of 8** requested days off are granted. Three people asked for Saturday, but four of the six have to work, so at least one request must be refused. Here that is Mert's.

## How it works

The model has one yes/no decision for every employee, day and shift: 6 × 7 × 3 = 126 in total. The rules are written as constraints on those decisions, and the goal is to refuse as few requests as possible. The CP-SAT solver from [Google OR-Tools](https://developers.google.com/optimization) then finds a schedule and proves that no other schedule refuses fewer.

Several schedules can be equally good, so another version of OR-Tools may print a different one.

The code is in [`scheduler.py`](scheduler.py).

## Run it

```bash
pip install -r ../requirements.txt
python main.py
python -m unittest
```

The tests check the schedule against every rule. On small teams they also compare it with trying every possible schedule.

## Limits

- The program looks at one week only and does not know who worked the night before Monday.
- It does not share refusals fairly between employees from week to week.
