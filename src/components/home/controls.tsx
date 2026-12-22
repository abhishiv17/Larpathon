import type { ReactNode } from "react";
import { STAKES } from "@/lib/score";

const Keys = ({ of }: { of: string[] }) => <span className="keys">{of.map((key) => <kbd key={key}>{key}</kbd>)}</span>;

const ROWS: { action: string; keyboard: ReactNode; mouse: ReactNode; phone: ReactNode }[] = [
  {
    action: "Walk",
    keyboard: <><Keys of={["W", "A", "S", "D"]} /> or <Keys of={["↑", "←", "↓", "→"]} /></>,
    mouse: "Click where you want to go. Or hold the button and lead the way with the cursor.",
    phone: <><span className="mini-stick" aria-hidden="true" /> Push the joystick, bottom left. Drag anywhere else and it comes to your thumb.</>,
  },
  {
    action: "Pick up, talk, face a Doubt",
    keyboard: <Keys of={["E"]} />,
    mouse: "Get close, then click whatever has the green ring, or the orange button.",
    phone: "Get close, then tap the orange button, bottom right.",
  },
  {
    action: "Say how sure you are",
    keyboard: <><Keys of={["Ctrl"]} /> + <Keys of={STAKES.map(({ stake }) => String(stake))} /></>,
    mouse: `Click ${STAKES.map(({ label }) => label).join(", ")}.`,
    phone: "Tap one.",
  },
  {
    action: "Call true or bluff in Rapid fire",
    keyboard: <><Keys of={["1", "2"]} /> or <Keys of={["←", "→"]} /></>,
    mouse: "Click True or Bluff.",
    phone: "Tap True or Bluff.",
  },
  {
    action: "Pause, or close a panel",
    keyboard: <Keys of={["Esc"]} />,
    mouse: "Click Pause, top right.",
    phone: "Tap Pause, top right.",
  },
];

export function Controls() {
  return (
    <table className="controls-table">
      <thead><tr><td /><th scope="col">Keyboard</th><th scope="col">Mouse</th><th scope="col">Phone</th></tr></thead>
      <tbody>
        {ROWS.map(({ action, keyboard, mouse, phone }) => (
          <tr key={action}>
            <th scope="row">{action}</th>
            <td data-label="Keyboard"><div>{keyboard}</div></td>
            <td data-label="Mouse"><div>{mouse}</div></td>
            <td data-label="Phone"><div>{phone}</div></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
