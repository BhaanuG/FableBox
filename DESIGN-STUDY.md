# Bingeo Product Design Study

## Scope and evidence

This study uses current public product announcements, help-center flows, official product pages and publicly surfaced interface screenshots. It does not claim access to authenticated customer accounts or every region/device variant. Streaming interfaces change frequently; screenshots and controls can differ by country, subscription and app version. Where current first-hand evidence was not available, that limitation is stated instead of inferred.

## Reference comparison

| Product | Observed strength | Trade-off to watch | Bingeo decision |
| --- | --- | --- | --- |
| Netflix | Its 2025 TV update puts search, My List and useful title context near the top; mobile uses a separate bottom navigation and content clips. | A large promoted feature can occupy most of the initial view; a clips feed depends on owned video assets and changes discovery into a separate viewing mode. | Keep the feature title’s runtime, year, cast/genre context and next action together. Use a dedicated mobile navigation. Do not imitate personalized ranking or add a clips feed without rights and assets. |
| Prime Video | Purpose-built Movies/TV destinations and explicit included-versus-extra-cost labeling help viewers understand what a title requires. | Subscription, rental and channel distinctions are part of Prime’s business complexity and can add cognitive load. Bingeo has no entitlement or payment data. | Keep Movies and Series distinct. Show only availability states that local data can substantiate; for this preview, playback is explicitly unconnected. |
| Crunchyroll | Browse supports categories, genres and seasonal simulcasts; its series flow makes season choice a first-class action. | Anime-specific terms, dub/sub and release-season models do not map to every film catalogue. The exact available options vary by title. | Keep genre and language filters visible and let series data expose seasons/episodes only when local episode records exist. Do not render invented season selectors. |
| JioHotstar / Disney+ Hotstar | Public product material emphasizes regional-language viewing and prominent continue-watching/live destinations; the app spans entertainment and live sports. | Sports-first navigation and regional catalogue availability are not universal. Current signed-in desktop/mobile views could not be independently inspected. | Let language be a real browse dimension. Keep sports/live destinations out of Bingeo until that content exists. |
| YouTube | Search and content filters help narrow a very large library; its official design guidance says the player should keep the video central and move secondary actions away from the image. | Creator/channel, comments and open-ended video discovery are specific to user-generated content. New expressive controls can become visually noisy. | Search actors/directors/genres/languages in one place. Keep the player quiet and controls available without covering the frame. |
| ZEE5 | The official watchlist flow is reversible and clear: save on a title, see a check state, and remove from the title or list. | The current public source verified the watchlist/account flow, not the user-requested multi-profile screen. Multiple profiles are therefore not assumed. | Make save/remove feedback immediate and consistent. Keep the local preview’s single account truthful; no unsupported profile switching. |
| aha | Its product pages foreground Telugu/Tamil stories and genre/recency collections, making regional identity useful for finding content. | Language-specialist storefront organization would be misleading for a catalogue that does not carry enough titles in each language. | Put language and regional collections in discovery, using live counts from Bingeo’s actual local data. |
| MX Player | Its help product is direct about basic playback; its current support notice says the OTT catalogue is joining Prime Video while MX’s local-player experience continues. | The standalone OTT surface is in transition, so its old catalogue interface is not a stable current design reference. | Borrow straightforward transport controls only. Keep Bingeo’s player and catalogue independent, and avoid pretending local playback or streaming is connected. |

## Product journeys and design decisions

1. **Open and choose:** one editorial spotlight provides a title, short synopsis, year, runtime, genres, rating and a details action. The next section is a real saved/resume shelf only when local state exists; the home page does not fabricate personalization.
2. **Search a known title:** search matches title, cast, director, language and genre, with the query reflected in the URL and results count.
3. **Browse by genre or language:** the same local catalogue powers discover links and movie filters; counts and empty states update from the data.
4. **Find a person:** cast and director names become clickable search paths; the results page identifies the matching person and titles.
5. **Evaluate a title:** details prioritize full poster, synopsis, runtime, release year, genre, language, rating and credits. Similar titles use shared genres instead of a generic recommendation label.
6. **Save a title:** a clear add/check state is reflected in My List and persists locally. This is device-local preview behavior, not a synced account service.
7. **Resume:** progress is saved only when an actual media source is present. No sample percentages are shown as if they were viewer history.
8. **Choose a series episode:** the UI renders season and episode controls only for series with explicit local episode metadata. Current generic series entries do not have full episode data.
9. **Watch:** the player supports a real local source when supplied and clearly reports when no source is connected. It does not present fake quality, subtitle or streaming services as functional.

## Bingeo design direction

- Use warm mineral surfaces for catalogue and information pages, with a deep evergreen navigation/player surface and a restrained clay accent. Reserve cinematic darkness for artwork and viewing.
- Treat the homepage feature as one clear editorial spotlight, then vary content presentation by task: saved titles as a compact rail, discovery as genre/language routes, and recent entries as a text-led list.
- Use poster crops only where the 2:3 artwork is intended; use landscape artwork only for landscape content. Keep images unique and lazy-loaded below the fold.
- Use direct labels and visible active states instead of decorative badges. Respect reduced motion, keyboard access and mobile touch reach.
- Keep registration absent because Bingeo is a sign-in-only local preview; do not imply a backend, synced profiles or subscriptions.

## Sources

- [Netflix: 2025 TV experience announcement](https://about.netflix.com/en/news/unveiling-our-innovative-new-tv-experience)
- [Netflix Help: updated mobile layout and navigation](https://help.netflix.com/en/node/575087423404644)
- [Netflix Help: updated TV experience and layout](https://help.netflix.com/en/node/321880164349028)
- [Prime Video: updated streaming experience](https://www.aboutamazon.com/news/entertainment/prime-video-updated-steaming-experience)
- [Crunchyroll Help: browse categories and genres](https://help.crunchyroll.com/hc/en-us/articles/26355675707412-What-shows-are-available-on-Crunchyroll)
- [Crunchyroll Help: access simulcast seasons](https://help.crunchyroll.com/article/how-can-i-access-the-list-of-available-simulcasts)
- [JioStar: regional-language product announcement](https://nsearchives.nseindia.com/corporate/kavinavora_29082025163335_SE_chairmanstat.pdf)
- [Public JioHotstar interface teardown (screenshots; secondary source)](https://assets.nextleap.app/submissions/HotstarProductteardown-af40b8fb-a874-4020-bbb7-c5909e04266f.pdf)
- [YouTube Blog: keeping the video central](https://blog.youtube/inside-youtube/design-principles-use-put-creators-center-stage/)
- [YouTube Help: updated visual/player experience](https://support.google.com/youtube/blog/380540176/new-visual-updates-for-you-a-more-expressive-and-intuitive-experience-%E2%9C%A8?hl=en-AU)
- [ZEE5 Help: add, view and remove watchlist titles](https://helpcenter.zee5.com/portal/en/kb/articles/watch-list-add-remove)
- [aha: Telugu and Tamil product description](https://apps.apple.com/in/app/aha-100-local-entertainment/id1488739001)
- [aha: genre and latest-release collections](https://www.aha.video/subscription/viewplans)
- [Amazon MX Player Help: current service transition](https://support.mxplayer.in/support/home)
