# AdAway website

[Jekyll site](https://adaway.org/) and [default blocklist](hosts.txt) for the [AdAway Android app](https://github.com/AdAway/AdAway). All site assets are local.

## Preview

With Ruby 3.4 and Bundler installed, run these commands and open [localhost:4000](http://localhost:4000/).

```sh
bundle install
bundle exec jekyll serve
```

Edit `index.html`, `export.html`, `_includes/` and `css/main.css`. Edit only `hosts.txt` for blocklist changes. Jekyll generates `domains.txt` automatically.

## Check changes

With Node.js 24, run the following in a second terminal while the preview is running.

```sh
npm ci --prefix tools
npm --prefix tools run validate
npm --prefix tools test
cd tools
npx playwright install chromium
npm run test:site
```

See [formatter instructions](tools/README.md) and [licenses](LICENSE.md).
