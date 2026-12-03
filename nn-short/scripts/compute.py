"""Every number shown in the Short is computed here (numpy, fixed seeds) -> data/nn.json."""
import json, math, sys, time
import numpy as np

out = {}
sig = lambda z: 1 / (1 + np.exp(-z))

# ---- S1/S2/S9: the single neuron from Episode 1 ----------------------------
w = np.array([1.0, 0.5]); b = -6.0
pts = {'A': [4, 7], 'B': [1, 5], 'C': [2, 8]}
neuron = {'w': w.tolist(), 'b': b, 'points': {}}
for k, x in pts.items():
    z = float(w @ np.array(x) + b)
    neuron['points'][k] = {'x': x, 'z': z, 'a': float(sig(z))}
# backprop through it for student A with target y = 1, loss L = (y - a)^2
x = np.array(pts['A'], float); y = 1.0
z = float(w @ x + b); a = float(sig(z)); L = (y - a) ** 2
dL_da = -2 * (y - a); da_dz = a * (1 - a); dz_dw1 = x[0]
neuron['backprop'] = dict(x1=x[0], z=z, a=a, y=y, L=L, dL_da=dL_da, da_dz=da_dz, dz_dw1=dz_dw1,
                          dL_dw1=dL_da * da_dz * dz_dw1)
out['neuron'] = neuron

# ---- S5-S8: line fitting, its loss landscape, gradient descent --------------
rng = np.random.default_rng(7)
n = 12
xs = np.sort(rng.uniform(-1.0, 1.6, n))
ys = 0.8 * xs + 0.3 + rng.normal(0, 0.18, n)
X = np.stack([xs, np.ones(n)], 1)
def loss(W): return float(np.mean((ys - X @ W) ** 2))
def grad(W): return (-2 / n) * X.T @ (ys - X @ W)
H = (2 / n) * X.T @ X
lam = np.linalg.eigvalsh(H)
wstar = np.linalg.lstsq(X, ys, rcond=None)[0]
start = np.array([-1.2, 1.6])
def descend(eta, steps):
    W = start.copy(); path = [[*W, loss(W)]]
    for _ in range(steps):
        W = W - eta * grad(W); path.append([*W, loss(W)])
    return path
good = descend(0.25, 40)
bad = descend(1.0, 12)
# a few lines for the "how wrong" scene: from the start guess, rotating to the best fit
fit = {'x': xs.tolist(), 'y': ys.tolist(), 'start': start.tolist(), 'start_loss': loss(start),
       'wstar': wstar.tolist(), 'min_loss': loss(wstar), 'hess_eigs': lam.tolist(),
       'eta_crit': 2 / lam.max(), 'good_eta': 0.25, 'good': good, 'bad_eta': 1.0, 'bad': bad}
G = 41; w1r = (-2.2, 2.8); w2r = (-1.7, 2.3)
g1 = np.linspace(*w1r, G); g2 = np.linspace(*w2r, G)
surf = [[loss(np.array([a1, a2])) for a1 in g1] for a2 in g2]
fit['surface'] = {'w1': w1r, 'w2': w2r, 'n': G, 'L': surf}
out['fit'] = fit

# ---- S3/S4/S10: a 2-16-16-1 sigmoid network learns two spirals -------------
rng = np.random.default_rng(3)
m = 150
tt = np.sqrt(rng.uniform(0, 1, m)) * 2.6 * math.pi + 0.35
pa = np.stack([tt * np.cos(tt), tt * np.sin(tt)], 1) / (2.95 * math.pi)
P = np.concatenate([pa, -pa]) + rng.normal(0, 0.025, (2 * m, 2))
Y = np.concatenate([np.ones(m), np.zeros(m)])[:, None]
sizes = [2, 16, 16, 1]
Ws = [rng.normal(0, 1.0, (sizes[i + 1], sizes[i])) * math.sqrt(1 / sizes[i]) * 2 for i in range(3)]
Bs = [np.zeros((sizes[i + 1], 1)) for i in range(3)]
Ws[0] *= 3.0
nparams = sum(W.size + B.size for W, B in zip(Ws, Bs))
def forward(Xin):
    A = [Xin.T]
    for W, B in zip(Ws, Bs): A.append(sig(W @ A[-1] + B))
    return A
eta = float(sys.argv[1]) if len(sys.argv) > 1 else 2.0
EPOCHS = int(sys.argv[2]) if len(sys.argv) > 2 else 20000
FG = 72
gx = np.linspace(-1.15, 1.15, FG)
GX = np.stack(np.meshgrid(gx, gx[::-1]), -1).reshape(-1, 2)
snaps = []
snap_at = sorted(set([0] + [int(round(v)) for v in np.geomspace(1, EPOCHS, 90)]))
t0 = time.time()
for ep in range(EPOCHS + 1):
    A = forward(P)
    out_ = A[-1]
    if ep in snap_at:
        Lv = float(np.mean((Y.T - out_) ** 2)); acc = float(np.mean((out_ > 0.5) == (Y.T > 0.5)))
        field = forward(GX)[-1].reshape(FG, FG)
        snaps.append({'epoch': ep, 'loss': Lv, 'acc': acc, 'field': np.round(field, 3).tolist()})
    if ep == EPOCHS: break
    # backprop of mean squared error, plain full-batch gradient descent
    d = (-2 / len(P)) * (Y.T - out_) * out_ * (1 - out_)
    for i in (2, 1, 0):
        gW = d @ A[i].T; gB = d.sum(1, keepdims=True)
        if i: d = (Ws[i].T @ d) * A[i] * (1 - A[i])
        Ws[i] -= eta * gW; Bs[i] -= eta * gB
print(f'spiral: eta {eta} epochs {EPOCHS} params {nparams} final acc {snaps[-1]["acc"]:.4f} loss {snaps[-1]["loss"]:.4f} ({time.time()-t0:.0f}s)', file=sys.stderr)
for s in snaps[::10]: print(' ', s['epoch'], round(s['acc'], 3), round(s['loss'], 4), file=sys.stderr)
out['spiral'] = {'points': np.round(P, 4).tolist(), 'labels': Y[:, 0].astype(int).tolist(), 'sizes': sizes,
                 'params': int(nparams), 'eta': eta, 'grid': FG, 'range': 1.15, 'snaps': snaps,
                 'W': [np.round(W, 3).tolist() for W in Ws], 'B': [np.round(B[:, 0], 3).tolist() for B in Bs]}
out['gpt3_params'] = 175_000_000_000
import os
os.makedirs('data', exist_ok=True)
json.dump(out, open('data/nn.json', 'w'), separators=(',', ':'))
print('fit: eigs', lam.round(3), 'eta_crit', round(2 / lam.max(), 3), 'start L', round(loss(start), 3), 'min', round(loss(wstar), 4), 'wstar', wstar.round(3), file=sys.stderr)
print('good end', np.round(good[-1], 4), 'bad L', [round(p[2], 2) for p in bad], file=sys.stderr)
