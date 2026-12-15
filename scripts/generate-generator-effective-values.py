"""Generate the RMS and average-power reference plots for the generator lesson."""

from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/simulari/generator-electric/effective-values.svg"

time = np.linspace(0, 1, 1201)
voltage = np.sin(2 * np.pi * time)
current = np.sin(2 * np.pi * time)
power = voltage * current
rms_level = 1 / np.sqrt(2)

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "font.size": 12,
    "axes.labelcolor": "#18332f",
    "text.color": "#18332f",
    "xtick.color": "#40554c",
    "ytick.color": "#40554c",
    "svg.fonttype": "none",
})

figure, axes = plt.subplots(3, 1, figsize=(7.2, 4.8), sharex=True)
figure.patch.set_facecolor("#fffefa")
time_ticks = [0, 0.25, 0.5, 0.75, 1]
time_labels = ["0", "T/4", "T/2", "3T/4", "T"]

for axis in axes:
    axis.set_facecolor("#fffefa")
    axis.set_xlim(0, 1)
    axis.set_xticks(time_ticks, time_labels)
    axis.grid(axis="x", color="#d4ded7", linewidth=0.8)
    axis.spines["top"].set_visible(False)
    axis.spines["right"].set_visible(False)
    axis.spines["left"].set_color("#9fb4a6")
    axis.spines["bottom"].set_color("#9fb4a6")
    axis.tick_params(length=0, pad=5)

axes[0].plot(time, voltage, color="#17685f", linewidth=2.4)
axes[0].axhline(rms_level, color="#c7792d", linewidth=1.6, linestyle=(0, (5, 3)))
axes[0].axhline(-rms_level, color="#c7792d", linewidth=1.6, linestyle=(0, (5, 3)))
axes[0].set_ylabel("u/Uₘ")
axes[0].set_yticks([-1, -rms_level, 0, rms_level, 1], ["−1", "−1/√2", "0", "1/√2", "1"])
axes[0].set_ylim(-1.18, 1.18)

axes[1].plot(time, current, color="#315da8", linewidth=2.4)
axes[1].axhline(rms_level, color="#c7792d", linewidth=1.6, linestyle=(0, (5, 3)))
axes[1].axhline(-rms_level, color="#c7792d", linewidth=1.6, linestyle=(0, (5, 3)))
axes[1].set_ylabel("i/Iₘ")
axes[1].set_yticks([-1, -rms_level, 0, rms_level, 1], ["−1", "−1/√2", "0", "1/√2", "1"])
axes[1].set_ylim(-1.18, 1.18)

axes[2].plot(time, power, color="#b6533c", linewidth=2.4)
axes[2].axhline(0.5, color="#c7792d", linewidth=1.6, linestyle=(0, (5, 3)))
axes[2].set_ylabel("p/(UₘIₘ)")
axes[2].set_yticks([0, 0.5, 1], ["0", "1/2", "1"])
axes[2].set_ylim(-0.08, 1.12)
axes[2].set_xlabel("t/T")

figure.tight_layout(pad=1.15)
figure.savefig(OUTPUT, format="svg", metadata={"Creator": "Praxis Science Lab", "Date": None})
svg_text = OUTPUT.read_text(encoding="utf-8")
OUTPUT.write_text("\n".join(line.rstrip() for line in svg_text.splitlines()) + "\n", encoding="utf-8")
print(f"Generated {OUTPUT.relative_to(ROOT)}")
