# Tool for collaborating on story maps with your team.

## Overview

This tool enables teams to create and share story maps, helping visualize project requirements and progress. Users can add, edit, and rearrange story cards in real time, making it easier for everyone to understand the overall product vision.

## Main Features

- Create and edit story maps
- Add, edit, and delete story cards
- Rearrange cards via drag-and-drop
- Real-time collaboration with team members
- See who is online, which view they are using, and when they are editing
- Manage story maps for each project
- Export story maps as Markdown or standalone HTML

## Usage

1. Create a new project.
2. Add story cards to the story map.
3. Edit and rearrange cards as needed.
4. Share with your team and collaborate together.

## Development & Environment

### Run

```bash
$ npm install
$ npm run dev
```

Collaborator presence is shared by the active application server process. If you deploy
multiple server instances, configure a shared presence/pub-sub service so users connected
to different instances can see one another.

## License

This project is licensed under the MIT License.