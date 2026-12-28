import temml from "temml";
import styles from "temml/dist/Temml-Local.css?raw";

// This file is loaded only when a text holds a formula. Temml's own small font stays out, because it must not be used
// commercially. The mathematical font of the device has the same characters.
const sheet = document.createElement("style");
sheet.textContent = `${styles.replace(/@font-face\s*\{[^}]*\}/, "")}
math .mathscr, mo.tml-prime { font-family: inherit; }`;
document.head.append(sheet);

export default temml;
