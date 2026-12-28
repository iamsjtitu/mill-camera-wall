const HINT = "Software chal raha hai. Band karne ke liye is icon par right-click karke Exit dabayein.";

// Keeps the app alive next to the clock when the window is closed.
function createTray({ Tray, Menu, icon, show, exit }) {
  const tray = new Tray(icon);
  let hinted = false;
  tray.setToolTip("Mill Camera");
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Mill Camera kholein", click: show },
    { type: "separator" },
    { label: "Exit (software band karein)", click: exit },
  ]));
  tray.on("click", show);
  tray.on("double-click", show);
  return {
    // shown once per run, the first time the window is closed
    hint() {
      if (hinted) return;
      hinted = true;
      tray.displayBalloon?.({ title: "Mill Camera", content: HINT, iconType: "info" });
    },
    destroy: () => tray.destroy(),
  };
}

module.exports = { createTray };
