# Quiz image prompts and asset paths

All 21 images were generated and saved under `public/assets/quizzes/` as JPG.

| File | Role | Prompt summary |
|------|------|----------------|
| `relationship-cover.jpg` | Cover | Couple in warm sophisticated living room, premium lifestyle editorial |
| `q1-argument-bathroom.jpg` | Q1 | Couple arguing; one glances toward bathroom door |
| `q2-lava-lamp.jpg` | Q2 | Northern Israel cabin bedroom with prominent lava lamp |
| `q3-watermelon.jpg` | Q3 | Couple examining a named watermelon in modern kitchen |
| `q4-accountant-dinner.jpg` | Q4 | Candlelit dinner in accountant office |
| `q5-letter-boundary.jpg` | Q5 | Couple at restaurant discussing communication boundary |
| `q6-folding-stool.jpg` | Q6 | Argument with folding stool between partners |
| `q7-eggplant-fridge.jpg` | Q7 | Late-night eggplant inspection at open fridge |
| `q8-shower-applause.jpg` | Q8 | Bathrobe exit with sincere applause |
| `q9-ferret-training.jpg` | Q9 | Couple training a realistic ferret |
| `q10-goodnight.jpg` | Q10 | Late-night good-night negotiation on bed |
| `result-container.jpg` | Result 1 | Attentive listening, warm living room |
| `result-practical-romantic.jpg` | Result 2 | Practical dinner preparation together |
| `result-logistical-mediator.jpg` | Result 3 | Planning with notebook and calendar |
| `result-diplomat.jpg` | Result 4 | Balanced conversation over coffee |
| `result-emotional-strategist.jpg` | Result 5 | Contemplative future discussion |
| `result-spontaneous.jpg` | Result 6 | Unplanned outdoor adventure |
| `result-boundary-keeper.jpg` | Result 7 | Calm boundary-setting conversation |
| `result-romantic-improviser.jpg` | Result 8 | Improvised romantic evening at home |
| `result-operations-manager.jpg` | Result 9 | Reviewing household schedule |
| `result-unexpected-romantic.jpg` | Result 10 | Unconventional elegant romantic moment |

Technical notes:

- Source generation used 4:3 aspect (closest available to requested 3:2).
- UI reserves `aspect-ratio: 3/2` and object-fit cover.
- Missing assets fall back to a neutral placeholder block without blocking the quiz.
