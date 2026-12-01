# Ep 1 — The Neuron

Target is about 8 min at roughly 150 words per minute. Every number on screen comes from this numpy neuron:
`w = [1.0, 0.5]`, `b = -6`, `σ(z) = 1/(1+e^(−z))`.
These weights are **picked by hand** (the screen says so). In Ep 4 the network finds weights by itself.

Checked outputs: Student A (4, 7) → z = 1.5, σ = 0.818 · Student B (1, 5) → z = −2.5, σ = 0.076 · Student C (2, 8) → z = 0, σ = 0.500.

---

### Scene 1 — Cold open · ~40 s
**Narration:**
When you ask ChatGPT a question, there's no rule book inside it. Nobody wrote down what a sentence is, or what a joke is. What's in there is a huge amount of one small calculation: multiply, add, decide. That's repeated billions of times. If you understand that one calculation, you've got the first brick of the whole building. So today, we build one.

**On screen:** Starfield. A wall of glowing text drifts towards the camera and dissolves into millions of cyan points. The camera pushes into one point until it fills the frame as a single glowing neuron. No equations.

---

### Scene 2 — Title · ~5 s
**Narration:** *(none, music sting)*
**On screen:** "NEURAL NETWORKS · Episode 1 · The Neuron" in white and gold. Hard cut on the beat.

---

### Scene 3 — Where the idea came from · ~45 s
**Narration:**
The idea is borrowed from your brain. A biological neuron collects signals from other cells through branches called dendrites. If the total signal is strong enough, the neuron fires, sending a pulse down its axon to the next cells. If it isn't strong enough, nothing happens.
In 1943, Warren McCulloch and Walter Pitts turned that into maths. Their neuron is a cartoon: real neurons are far messier. But the cartoon turned out to be enough to build a lot of what we call AI today.

**On screen:** A stylised 2D biological neuron, with dendrites, cell body and axon labelled in gold one at a time. Small pulses flow in, a charge meter fills up, and the neuron fires with a soft blip. Then it morphs into a clean cyan circle with input lines. Caption: "McCulloch & Pitts, 1943".

---

### Scene 4 — A question for our neuron · ~30 s
**Narration:**
Let's give our neuron a job. Will a student pass tomorrow's exam? We'll give it two clues: how many hours they studied, and how many hours they slept. These students are made up, but the maths you're about to see is exactly the maths inside real networks.

**On screen:** Two input nodes slide in, labelled "hours studied" and "hours slept". One output node has a question mark. Small text in the corner: "toy example · made-up students".

---

### Scene 5 — Inputs and weights · ~45 s
**Narration:**
First, the inputs. We call hours studied x one, and hours slept x two.
Not every clue matters equally, so each input gets a weight. That's a number saying how much the neuron cares about that clue. Hours studied gets weight w one, equal to one. Sleep gets w two, equal to a half. The neuron multiplies each input by its weight. A big weight makes a loud input, and a small weight makes a quiet one.

**On screen:** Symbols appear one at a time: $x_1$, $x_2$, then $w_1 = 1$ and $w_2 = 0.5$ on the connections. The connection thickness matches the weight size. Products $w_1x_1$ and $w_2x_2$ appear in orange.

---

### Scene 6 — Adding up, and the bias · ~50 s
**Narration:**
Next, the neuron adds the weighted inputs together. Then it adds one more number, called the bias, b. Why? The bias sets how easy it is to impress this neuron. A very negative bias means the inputs have to work hard before the neuron says yes. Ours is minus six.
Together, that gives one number we call z.

**On screen:** The equation builds a phrase at a time, in Claude orange:
$z = w_1x_1 + w_2x_2 + b$
A gold label for each symbol pops in as it is spoken. Then $b = -6$ appears and the bias drawn as a "bar to clear" drops downwards.

---

### Scene 7 — Run it: Student A · ~35 s
**Narration:**
Student A studied for four hours and slept for seven. Four times one is four. Seven times a half is three and a half. Add them, and you get seven and a half. Then minus six gives z equals one and a half. A positive number means the neuron leans towards "yes".

**On screen:** Numbers flow along the connections in real time: $4 \times 1 = 4$, $7 \times 0.5 = 3.5$. The sum lights up: $4 + 3.5 - 6 = 1.5$. Each arithmetic step comes with a soft blip.

---

### Scene 8 — The activation function · ~60 s
**Narration:**
But z can be any number: one and a half, minus forty, a thousand. We want an answer, so the last step is the activation function.
The original idea was a hard switch: if z is above zero, output one, otherwise output zero. That works, but it's brutal. A tiny nudge to z can flip the answer completely.
So instead we use a smooth version called the sigmoid. Here's where its shape comes from. When z is large, e to the minus z is almost zero, so the output is almost one. When z is very negative, e to the minus z is huge, so the output is almost zero. Right at z equals zero, you get exactly a half. So the sigmoid squeezes any number into the range from zero to one, and we can read the result as confidence. Smoothness will also matter a lot in episode four.

**On screen:** A step function draws in gold. A "flip!" flash marks the jump at 0. The sigmoid then morphs out of the step, in cyan. The formula appears piece by piece with a real fraction bar:
$\sigma(z) = \dfrac{1}{1 + e^{-z}}$
Three live probes slide along the curve: $z=5 \to 0.993$, $z=-5 \to 0.007$, $z=0 \to 0.5$.

---

### Scene 9 — Two students, two answers · ~35 s
**Narration:**
Back to Student A: z was one and a half, and the sigmoid of one and a half is about zero point eight two. That's an 82 percent "pass".
Student B studied for one hour and slept for five. One, plus two and a half, minus six gives minus two and a half. The sigmoid of that is about zero point zero eight, so only 8 percent.

**On screen:** Split screen with the same neuron on both sides. Left: $\sigma(1.5) \approx 0.82$, with the output node glowing bright gold. Right: $(1)(1) + (5)(0.5) - 6 = -2.5$ and $\sigma(-2.5) \approx 0.08$, with the node dim.

---

### Scene 10 — The decision boundary · ~65 s
**Narration:**
Now for the most useful way to see a neuron. Draw a map: hours studied across, hours slept up. Every point on this map is a possible student. Let's run our neuron on every single point and colour it by the answer, gold for pass and navy for fail.
Look at the edge between the colours: it's a perfectly straight line. That's no accident. The neuron is exactly half-sure where z equals zero, and the equation w one x one, plus w two x two, plus b, equals zero is the equation of a straight line. This line is called the decision boundary. One neuron can only ever split the world with a straight cut.

**On screen:** Axes 0–10 for both inputs. The map fills in as the neuron is evaluated on every pixel, a real numpy grid. Students A and B are shown as dots. The boundary line $x_1 + 0.5x_2 - 6 = 0$ glows white, running from (6, 0) to (1, 10). The equation appears:
$w_1x_1 + w_2x_2 + b = 0$
A gentle camera drift across the map.

---

### Scene 11 — Turning the knobs · ~45 s
**Narration:**
Watch what happens when we change the numbers. Change the weights, and the line rotates. Change the bias, and the line slides. Our neuron is just three knobs: w one, w two and b. Every setting of those knobs draws a different line.
We chose these values by hand. Learning, which is what a whole field of AI is named after, is the machine finding good knob settings for itself. That's where this series is heading.

**On screen:** Three on-screen dials labelled $w_1$, $w_2$ and $b$. As each one turns, the coloured map recomputes live and the line rotates or slides. The dials click softly. Caption: "weights chosen by hand · Ep 4: the network finds them itself".

---

### Scene 12 — Pause and try · ~35 s
**Narration:**
Your turn. Student C studied for two hours and slept for eight. Using the same neuron, what does it output? Pause now if you want more time.
…
Two times one is two. Eight times a half is four. Two plus four minus six is zero. And the sigmoid of zero is exactly one half. Student C sits right on the line, and the neuron genuinely can't decide.

**On screen:** "PAUSE & TRY" in gold, the values $x_1 = 2$, $x_2 = 8$, and the formulas from earlier. A 5-second circular countdown ticks with soft clicks. Reveal: $2 + 4 - 6 = 0$, then $\sigma(0) = 0.5$. Student C's dot lands exactly on the boundary line and pulses.

---

### Scene 13 — What one neuron can't do · ~40 s
**Narration:**
So one neuron draws one straight line. Here's a puzzle it can't solve. Two switches, and the output should be "on" only when exactly one switch is on. Put the four cases on the map. Try any line you like. No straight line separates them. In 1969, Marvin Minsky and Seymour Papert's book *Perceptrons* made this kind of limit famous. The answer turned out to be simple: use more than one neuron.

**On screen:** Four dots at the corners of a square: (0,0) and (1,1) navy, (0,1) and (1,0) gold. A line tries many angles quickly, and every attempt flashes red. Caption: "Minsky & Papert, *Perceptrons*, 1969". The text "one line isn't enough" fades in.

---

### Scene 14 — Finale: the ladder · ~65 s
**Narration:**
Our neuron has three numbers. Now give it neighbours. A layer of neurons, and then another layer feeding into the next. Each connection is one more weight, one more knob.
In episode six, we'll build a network that reads handwritten digits. It has about a hundred thousand knobs.
In 2012, a network called AlexNet learned to recognise objects in photos. It has about sixty million.
And GPT-3, an ancestor of ChatGPT, has a hundred and seventy-five billion.
Every one of those knobs does exactly what you just did by hand: multiply, add, decide.
Next time, we connect them.

**On screen:** The camera pulls back from our single neuron, with "3" in gold in the corner counter. Neighbours light up into a layer, then into layers, and every connection pulses with soft blips. The counter rolls up and stops at each rung of the ladder, with a gold flash on each stop:
- **3**: our neuron
- **101 770**: our Ep 6 digit reader (784 → 128 → 10), counted in numpy and labelled "Ep 6"
- **≈ 60 000 000**: AlexNet, 2012, shown as a stack of image filters
- **175 000 000 000**: GPT-3, 2020

Each rung zooms out faster, and the blips thicken into a chord. At the last rung the network is a galaxy of cyan points filling the starfield, landing on the music's peak. Then a hard cut to black and white text: "Ep 2 — Layers". Silence, then one final blip.

---

**Total ≈ 8 min 15 s** (re-timed to your audio in the sync step).

Sources for facts on screen: McCulloch & Pitts (1943), *A Logical Calculus of the Ideas Immanent in Nervous Activity*. Minsky & Papert (1969), *Perceptrons*. Krizhevsky, Sutskever & Hinton (2012), *ImageNet Classification with Deep Convolutional Neural Networks*, AlexNet has ≈60 M parameters. Brown et al. (2020), *Language Models are Few-Shot Learners*, GPT-3 has 175 B parameters.
