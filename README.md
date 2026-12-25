# writing basket

A website for one person's writing, drawn in wax crayon. Every piece is a patch on one quilt, with its own basket. Visitors write their name, open a patch, read, leave flowers and sew on comments. The owner writes on the same page, and everything they write is saved to GitHub and shown to everyone.

![All the pieces as one quilt](art/screenshot.jpg)

It runs on GitHub, and what visitors leave is kept by [playhtml](https://playhtml.fun), which is free. There is nothing to install or build.

## What people see

- **Visitors** see everything the owner writes. They can read, play sounds, search, press tags, and copy the link to one piece. They can't change the writing.
- **The owner** sees the same pieces and can write in them. There are no drafts.

## What visitors can do

- **Come in.** The page asks for a name first. The button says "come in without a name" until they write one, and then "come in as June". Without a name they have no name tag, and their comments are signed "a passerby". A name is kept in their browser. Without one, they are asked again next time.
- **Have their own colors.** Everyone gets one of the color pairs in `code/look/colors.js`, by chance. The patch that asks their name, their bee and their comments are all in it, so they can tell which things are theirs.
- **See each other.** Everyone is a small bee, and the bees of people looking at the same piece show up together.
- **Leave a flower.** Double tap anywhere on a piece. There are eight kinds: the six from the Sonic Archive Ecosystem, a lily and an orchid. There is no limit, and a new flower always lands beside the others, never on top.
- **Grow a flower.** Double tap one that is already there and it gets a little bigger. It stops after three times, whoever does it. Press a flower once to see who planted it and who grew it. Anyone can also drag a flower to spin it.
- **Comment.** Write, then press where it should be sewn on. There is no limit. Nothing can cover your words: what would is moved beside them.
- **Delete it.** Press your own flower or comment, then "delete". People only get this on what they left themselves, in the same browser and under the same name.

To take out somebody else's, open the piece in the browser you write in, press the flower or comment, then "delete". It is gone for everyone.

## Set it up

1. **Get the files into a repository.** Make a new repository on GitHub, choose "uploading an existing file", and drag in everything inside this folder, with the `art`, `code` and `writing` folders. Skip this if you are reading this on GitHub already.
2. **Make it public.** Open Settings, then General. At the bottom, under "Danger Zone", choose "Change visibility". GitHub Pages needs a public repository on the free plan.
3. **Turn on the website.** Open Settings, then Pages. Under "Build and deployment", set Source to "Deploy from a branch", choose `main` and `/ (root)`, and save. After a minute or two it is at `https://YOUR-NAME.github.io/REPOSITORY-NAME/`. That is the link to give people.
4. **Make your key.** This is what lets you, and nobody else, put writing on the website.
   - Open https://github.com/settings/personal-access-tokens/new
   - Give it a name and an end date.
   - Under "Repository access", choose "Only select repositories" and pick this one.
   - Under "Permissions", add "Contents" and set it to "Read and write". Nothing else is needed.
   - Generate it and copy it. GitHub shows it only once.
5. **Start writing.** Open your website with `#write` at the end of the address, and paste the key. Visitors see no button for this. You do this once in each browser you write in.
6. **Make the welcome yours.** The first patch, "start here", tells visitors what this is and how to get around. It is a piece like any other: open it, and change the words. Visitors land on it when they come in, unless their link is to another piece. It always stays the first patch, with a pin beside its basket, whatever you call it. The rest are in order, newest first.

## Write

The page is plain text. Three buttons sit under it: sound, picture and dictate.

- **Headings, bold, italic, lists:** type `/` and pick one. `/h` and Enter is enough for a heading.
- **Sounds:** press the sound button, then "record" or "add a file". It is sewn in under the paragraph you are in, with a play button, and it is kept with the piece. You can give it a name. A sound can be up to 20 MB, about 25 minutes of a recording.
- **Pictures:** these are sewn in the same way.
- **Delete a sound or a picture:** right click it. On a phone, press and hold it.
- **Dictate:** this is not a recording. You speak, and it writes your words down.
- **Tags:** write `#word` anywhere. Press one, and every piece that has it lights up. There is no separate tag list.

## Saving

There is nothing to press. When you stop writing for a few seconds, the piece is saved to GitHub, and visitors see it a minute or two later.

- The line under a piece says "saving", and then "saved" once GitHub has it. If it says "not saved yet", there is no connection or the key has run out. It keeps trying by itself.
- **There are no drafts.** Whatever you write is public, also when it is half finished.
- Deleting a piece takes it off GitHub and the website. It waits in the bin of the browser you deleted it in, so you can still put it back.
- If you close the page before it says "saved", the browser keeps the words and sends them the next time you open the page there.

## Good to know

- **Keep the key to yourself.** Anyone who has it can change this repository. It is kept in your browser, where your other pages at `YOUR-NAME.github.io` could read it too, so don't write on a shared computer. To take it out, open the address with `#write` at the end again and choose "log out". If it gets out, delete it on GitHub and make a new one.
- **Old versions stay on GitHub.** The repository is public and keeps its history. Someone who looks there can find a piece after you delete it, and every earlier version of it.
- **What visitors leave is not on GitHub.** Names, flowers and comments go to playhtml's shared server, which its maker runs. Anyone can read them there, and they are not encrypted. Bees are only passed along live, not kept. Read https://playhtml.fun/privacy
- **There is no lock on flowers and comments.** The page only lets people take back their own, but someone who knows how to use a browser's developer tools could change or remove anyone's. Your writing is safe from this: it is on GitHub, and needs your key.
- **Nobody checks comments.** They show up at once and there is no word filter, so look in now and then.
- **A new address starts empty.** Flowers and comments belong to the website's address, so a new repository name or domain name leaves the old ones behind.
- **Many changes at once can wait.** GitHub limits how often it rebuilds a website, to around 10 times an hour, so a busy hour may show up late.
- **Sounds are public too.** Anyone can download them, and they stay in the repository's history like the writing does.
- **Dictating** uses the browser's speech recognition. Some browsers, including Chrome, send the sound to their maker to turn it into words.

## Bring writing over from the Claude version

In the Claude version, open a piece, press the share icon and choose "download everything". You get one file. On the website, after adding your key, open the address with `#write` at the end again, choose "import from Claude" and pick that file. All of it goes online, so take out what you do not want to show first. The two copies are separate after that.

## Change how it looks

- **Name:** `<title>` in `index.html`.
- **Colors:** `code/look/colors.js`. Text is adjusted by itself so that it stays readable.
- **Soil and pink:** `SOIL` and `INK` in `code/look/paint.js`.
- **Icon colors:** `DO` in the same file. Each color is a kind of thing: pink takes you somewhere, cream is something you do, yellow is a favorite.
- **No visitors' things:** set `play: false` in `site.js`. The names, bees, flowers and comments are left out, and playhtml isn't used.
- **Your own domain name:** fill in your GitHub name and the repository in `site.js`.

## How it is made

Plain HTML, CSS and JavaScript. The one library is playhtml 2.17.1 by Spencer Chang (MIT license), which is in the folder.

```
index.html          the page itself
site.js             which repository the website belongs to, and whether visitors can leave things
writing/            what you wrote
  list.json           the names of everything below
  start-here.json     the welcome, always the first patch
  walking-home.json   a piece that is only words is one file
  letter-to-june/     a piece with sounds or pictures is a folder
    words.json          its words
    the-kettle.webm     its sounds, by the names you gave them
    picture.jpg         its pictures
art/                drawings
  bee.png
  baskets/
  flowers/
code/
  page/             writing and reading
    app.js            pieces, saving, the list, the editor, the / menu, tags
    text.js           turns the editor's contents into plain data and back, and finds tags
    sound.js          recording and playing sounds, and sewing sounds and pictures in
    web.js            reads the website, saves to GitHub, keeps files, dictation
  look/             how it is drawn
    colors.js         the color pairs
    crayon.js         the crayon texture
    paint.js          soil, patches, scraps, stitches and icons
    quilt.js          the patch shapes of the full view
  visitors/         what other people do
    bees.js, bees.css names, bees, flowers and comments
    flowers.js        which flowers there are
    play.js           keeps and shares what visitors leave
    playhtml/         the playhtml library
```

A piece is plain data, never HTML:

```js
{ id, title, c: 'color name', made, edited, pin, rev,
  body: [ { t: 'p', r: [ { s: 'words', b: 1, i: 1, u: 'https://…' } ] },   // t: p, h, ul or ol
          { t: 'img', a: 'picture id' },
          { t: 'snd', a: 'sound id', d: 12.5, n: 'its name', w: 'its wave, as digits' } ] }
```

The browser the owner writes in keeps a copy in `localStorage` under `wb_p_<id>`, and sounds and pictures in IndexedDB, until GitHub has them. Each save is one commit to `writing/` through GitHub's API. Files and folders are named after the title, and get a new name when the title changes. Links keep working, because they use the piece's `id`. In a piece with sounds or pictures, `words.json` also has `files`, which says which file belongs to which id. To try it on your computer, run `python3 -m http.server 8000` in this folder and open http://localhost:8000.

There is no license file, so people can read the website but have no stated permission to reuse the writing, code or drawings. playhtml has its own, in `code/visitors/playhtml/playhtml-LICENSE.txt`.
