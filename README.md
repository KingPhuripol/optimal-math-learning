# OML: Optimal Mathematics Learning

OML is a maths practice page for Thai lower-secondary students (ม.1-3). It finds the level a student can handle, keeps choosing questions near it, and when an answer is wrong it names the likely mistake and shows the steps.

[Try it (in Thai)](https://kingphuripol.github.io/optimal-math-learning/) | [Paper, ICCE 2025](https://doi.org/10.58459/icce.2025.6091) | [How it works](docs/model.md) | [History](docs/history.md) | [Cite](#cite)

<img src="docs/assets/practice.png" alt="A trigonometry question in Thai. The student subtracted two sides instead of using the Pythagorean theorem. The page names that mistake and shows three steps. At the right, a diver hangs at level 3 of 5 in a column of sea.">

> **This is a new implementation, written in December 2026 from the published paper.**
> It does not use the study's problem bank or student data. This version has not been tested with students, and its problems and explanations still need a maths teacher's review.

## What changed since the paper

| | 2025 study | This version |
|---|---|---|
| Difficulty | 5 levels, Table 1 | The same 5 levels, applied by code |
| Choosing questions | From the level found in the pre-test | Updated after every answer |
| Problems | Collected from other sources | 30 generators that draw new numbers. Most have many versions; the smallest has 7 |
| Wrong answers | No diagnosis described | Every wrong choice comes from a named mistake |
| After a mistake in practice | Not described | The same problem type returns once, three questions later |
| Problems at the same level | Listed as future work | `tools/calibrate.mjs` estimates each one from real answers |
| Where it runs | A Django server | In the browser: no account, and progress stays on the device |

## Topics

Statistics (ม.2) and trigonometric ratios (ม.3), the two topics in the study, plus numbers and algebra (ม.1-3). Each has two problem types at each of the five levels.

## Run it

The page has no dependencies and no build step:

```bash
python3 -m http.server 8780
```

Then open http://localhost:8780. The tests need Node 20 or newer:

```bash
node --test
```

They build 500 problems of each type and work out every answer a second way. They also carry out every named mistake again and check that it leads to the number shown.

## Results

### Simulated learners

1,000 simulated learners, 30 practice questions each. "Fit" is the share of questions with a 55-85% chance of success. "Error" is how far the final ability estimate is from the truth, in logits. Run `node tools/simulate.mjs` to repeat it.

| Case | Fit, placed once | Fit, adaptive | Error, placed once | Error, adaptive |
|---|---|---|---|---|
| Ability stays the same | 69% | 77% | 0.85 | 0.46 |
| Ability grows by 1 logit | 57% | 75% | 1.40 | 0.72 |
| Ability grows by 2 logits | 40% | 57% | 2.30 | 1.21 |
| Levels barely differ in real difficulty | 53% | 56% | 0.96 | 1.15 |

Updating after every answer helps most when ability is changing. The last row is a warning: if the five levels do not really differ in difficulty, the estimate gets worse, not better. That is why the difficulties have to be calibrated with real answers. None of this shows that students learn more.

### Reported in the paper

50 students in Grades 8 and 9 took a pre-test and a post-test. The mean gain was 3.56 for those who used OML beside their normal classes and 1.48 for those who did not. Those results belong to the original system and its own problems, not to this version.

## Before using it with students

1. Have a maths teacher review the 30 problem types, their levels and the named mistakes. Some types, such as variance, modular arithmetic and triangle area from sine, may go beyond the lower-secondary curriculum.
2. Collect answers. A student can download their own as a CSV file with no name in it. In simulation, about 300 students per topic gave useful estimates and 100 did not.
3. Run `node tools/calibrate.mjs answers/*.csv`, with one file per student, and compare the estimated difficulties with the assumed ones.

## Cite

```bibtex
@inproceedings{rodjananant2025oml,
  title     = {An Online Mathematics Learning Platform for {Thai} Student Based on a 5-levels Math Problem Difficulty Model},
  author    = {Rodjananant, Narabodee and Polasa, Phurinat and Kritsuthikul, Nattapol},
  booktitle = {Proceedings of the 33rd International Conference on Computers in Education},
  publisher = {Asia-Pacific Society for Computers in Education},
  year      = {2025},
  doi       = {10.58459/icce.2025.6091}
}
```

## License

The code is under the [MIT License](LICENSE). The Anuphan and Sriracha fonts are under the SIL Open Font License.
