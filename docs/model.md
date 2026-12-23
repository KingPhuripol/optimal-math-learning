# How OML chooses a question

## Levels

Each problem type in `js/problems/` declares what Table 1 of the paper asks about. `js/levels.js` turns that into a level, so a level is never typed in by hand.

| Level | Concepts needed | Quick to work out? |
|---|---|---|
| 1 | 1 basic | Yes |
| 2 | 1 basic | No |
| 3 | 2-3 basic | Yes |
| 4 | 2-3 basic | No |
| 5 | Advanced | Either |

"Quick" and "advanced" are still judgements. They are ours, reviewed by the author, a mathematics teaching assistant, and not measured with students.

## Ability

`js/engine.js` keeps one number per topic, θ, on the same scale as difficulty *b*:

P(correct) = 0.25 + 0.75 / (1 + e^(b − θ))

The 0.25 is the chance of guessing one of four choices. After each answer θ moves toward what the answer suggests. A right answer that could have been a guess moves it less, and steps shrink as answers accumulate, down to a floor, so the estimate can still follow a student who is improving.

The page offers "I don't know how" on every question. It counts the same as a wrong answer. A student who uses it instead of guessing has fewer lucky right answers, so the 0.25 is lowered for that student according to how often they skip. Without this, students who skip honestly would be rated below students who guess.

The five levels start at b = −2, −1, 0, 1 and 2. **This even spacing is an assumption**, not a measurement.

## Choosing

- **Placement, 8 questions:** the level closest to a 68% chance of success. With one lucky guess in four, that is where an answer tells us most.
- **Practice:** the level closest to a 70% chance of success, using the problem type seen least.
- **After a miss in practice:** the same type returns after three other questions, with new numbers. It returns once; if it is missed again, the level is left to drop. Misses during placement do not return.

Placement ends at level 4 at most. Eight right answers in a row are not enough evidence for level 5, so a strong student gets there by practising: three more right answers after a perfect placement.

The level shown to the student is the highest one whose difficulty is at or below θ.

## Calibrating

`tools/calibrate.mjs` estimates the real difficulty of each problem type from downloaded answers. It uses marginal maximum likelihood, the usual method in item response theory. An earlier version estimated students and problems jointly. With 30 answers per student it stretched the scale, and adding students did not help, so it was replaced.

Every answer is followed by a worked solution, so the second question of a type is easier than the first. The first and later attempts are therefore estimated as separate items, and only the first is reported. Later attempts cannot simply be dropped: the page chose each question from all earlier answers, and leaving some out biases the result however many students there are.

Answers show only how hard the types are compared with each other, so each topic keeps the average of its assumed difficulties. In the test, hidden difficulties start 0.91 logits away from the assumed ones on average (RMSE) and are recovered to within about 0.1 with 1,500 simulated learners, 0.2 with 300 and 0.5 with 100. The method assumes that ability stays the same while the answers are collected, apart from that practice effect.

Problem types answered by fewer than 100 students are marked as too few. The output is for a person to read: nothing updates the levels automatically.

## Wrong choices

Each generator lists wrong answers with the mistake that produces them, such as answering with the LCM instead of the GCD, or leaving out a square. `test/mistakes.test.mjs` carries out each mistake again from the question's own numbers. The page says the student *probably* made the mistake, because the same number can be reached in other ways or by guessing.

## Ideas we borrowed

No code was copied from these projects.

| Idea | Source |
|---|---|
| Elo-style ability estimates with a guessing floor | [Pelánek, 2016](https://www.fi.muni.cz/~xpelanek/publications/CAE-elo.pdf); [Papoušek et al., 2014](https://www.fi.muni.cz/~xpelanek/publications/EDM14-adaptive-facts.pdf) |
| Choosing the most informative question | [catsim](https://github.com/douglasrizzo/catsim) |
| Estimating difficulty from answers | [GIRTH](https://github.com/eribean/girth), [py-irt](https://github.com/nd-ball/py-irt) |
| Generating problems with known answers | [mathgenerator](https://github.com/lukew3/mathgenerator), [mathematics_dataset](https://github.com/google-deepmind/mathematics_dataset) |
| Wrong choices that reveal a misconception | [Eedi](https://www.kaggle.com/competitions/eedi-mining-misconceptions-in-mathematics) |
| Worked steps in an open tutor | [OATutor](https://github.com/CAHLR/OATutor) |
