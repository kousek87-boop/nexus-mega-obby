from pathlib import Path
import zipfile
src=Path("/mnt/data/NEXUS-MEGA-OBBY-UPGRADE.html").read_text(encoding="utf-8")
# Extract inline game JS, exclude external Three.js script
start=src.index("<script>\n")+len("<script>\n")
end=src.index("</script>",start)
js=src[start:end]
# Save JS and a simple compatible index reference guide
p=Path("/mnt/data/game.js")
p.write_text(js,encoding="utf-8")
print("Created game.js from the current upgrade code.")
