# Zach Leander Bihag

I’m a full-stack engineer based in Cebu, Philippines. I design mobile interfaces and build web applications from the user interface to the database.

[Live portfolio](https://zach-bihag-portfolio.vercel.app/) · [Resume](public/Resume_Zach.pdf) · [LinkedIn](https://www.linkedin.com/in/zach-bihag-2a0166366/) · [GitHub](https://github.com/bihagzach22-lab) · [Email](mailto:bihagzach22@gmail.com)

## Projects

- [Mercy’s Boarding House](https://mb-house.vercel.app/) helps prospective tenants explore the property in Mandaue City, view photos, and find contact details.
- [NoteFlow](https://note-flow-tau-one.vercel.app/) is a simple app for writing and organizing personal notes.

## Explore the portfolio

Click or tap the animated background to turn the page. The scenery cycles from **Enchanted Forest** to **Aurora**, **Sunset**, and **Ocean**, then returns to the forest. Each scene has its own portrait and color palette.

The site uses Angular 22, TypeScript, and SCSS. Canvas 2D draws the moving scenery, and the View Transitions API powers the page turn where supported.

## Run locally

Open the project folder in VS Code and start a PowerShell terminal. With [fnm](https://github.com/Schniz/fnm) installed, run these commands from the folder containing `package.json`.

```powershell
fnm env --shell powershell | Out-String | Invoke-Expression
fnm install 24.24.0
fnm use
npm.cmd ci
npm.cmd start
```

Open [localhost:4200](http://localhost:4200/). In a new terminal, repeat the `fnm env` and `fnm use` commands before starting the server. The Node.js version is pinned in [`.node-version`](.node-version).

## Test and build

Run the Vitest suite once, then build the production site.

```powershell
npm.cmd test -- --watch=false
npm.cmd run build
```

Angular writes the static site to `dist/portfolio-zach/browser/`.

## Where to make changes

| What to update | Files |
| --- | --- |
| Portfolio content, links, and navigation | [app.ts](src/app/app.ts) and [app.html](src/app/app.html) |
| Scene order and portraits | [designs.ts](src/app/designs.ts) and the initial theme in [index.html](src/index.html) |
| Animated backgrounds | [landscapes.ts](src/app/landscapes.ts) and [waves.ts](src/app/waves.ts) |
| Layout, colors, and page turns | [app.scss](src/app/app.scss) and the SCSS files in [src](src/) |
| Resume, project previews, and portraits | [public](public/) |

The portfolio uses Plus Jakarta Sans and [Devicon icons](public/devicon/LICENSE).
