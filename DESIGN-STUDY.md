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
| MUBI | Its own help page describes a home organized around named curations (including a curator spotlight and new releases), with search for deeper hand-picked discovery. | A daily editorial slate is a curation promise that cannot be supported by Bingeo’s static sample catalogue. | Use a small, explicit editor selection and title-specific context; do not imply a continuously updated service. |
| A24 Films | Its official films page is a year-led filmography with director and starring credits alongside viewing availability. | A studio's single-label catalogue is narrower than a multi-source discovery library. | Make director and cast credits useful navigation and expose year/title context in catalogue views. |
| Criterion Collection / Channel | The Channel exposes browse destinations and films/special features from the Collection; the Collection's identity is attached to a considered archive. | It relies on a deep, rights-cleared catalogue and editorial metadata. | Give Bingeo's collection a human-readable editorial structure while labeling it as a local sample library. |

## Typography and visual identity

The interface uses Source Sans 3 for navigation, controls and readable metadata, paired with Newsreader for film titles and editorial headings. The contrast is intentionally functional: compact sans-serif labels support scanning while the serif gives film names and section titles an editorial voice. Both font requests are optional and have system fallbacks. The product palette stays in the requested dark direction: near-black viewing surfaces, charcoal catalogue surfaces, subdued green-black secondary planes, warm ivory text and a restrained bronze accent. Artwork supplies most of the color; the interface does not add gradients except where an image needs a legible text edge.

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

- Keep the whole catalogue in near-black and charcoal. Use one subdued bronze accent for active states, ratings and editorial markers; let the film artwork supply stronger color.
- Use a compact, labeled top navigation on desktop and a dedicated touch menu on mobile. Keep the logo, destinations and search within a single masthead.
- Give the homepage one bounded full-screen spotlight, a title-specific poster, a short discovery index, and a text-led recent list. Avoid stacking identical poster rails as the only way to browse.
- Treat the homepage feature as one clear editorial spotlight, then vary content presentation by task: saved titles as a compact rail, discovery as genre/language routes, and recent entries as a text-led list.
- Use poster crops only where the 2:3 artwork is intended; use landscape artwork only for landscape content. Keep images unique and lazy-loaded below the fold.
- Use Newsreader for display titles and Source Sans 3 for interface text, metadata and long copy. Reserve display scale for the featured film and page titles; keep supporting hierarchy restrained.
- Use direct labels and visible active states instead of decorative badges. Respect reduced motion, keyboard access and mobile touch reach.
- Keep registration absent because Bingeo is a sign-in-only local preview; do not imply a backend, synced profiles or subscriptions.
- Keep only artwork with a traceable source; when a landscape still is missing, show that title's own poster without cropping it as a false scene. Some legacy TMDB paths were unreachable during audit and were replaced with source-attributed artwork or a same-title fallback.

## Sources

- [Netflix: 2025 TV experience announcement](https://about.netflix.com/en/news/unveiling-our-innovative-new-tv-experience)
- [Netflix Help: updated mobile layout and navigation](https://help.netflix.com/en/node/575087423404644)
- [Netflix Help: updated TV experience and layout](https://help.netflix.com/en/node/321880164349028)
- [Netflix Tudum: official Blue Eye Samurai key art and series guide](https://www.netflix.com/tudum/articles/blue-eye-samurai-release-date)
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
- [MUBI Help: curated home and search](https://help.mubi.com/article/261-how-do-i-find-what-to-watch)
- [A24 Films: year, director and cast listing](https://a24films.com/films)
- [Criterion Channel: browse and special features](https://www.criterionchannel.com/discover/from-the-criterion-collection)
- [Google Fonts metadata: Source Serif 4 license and designer](https://github.com/google/fonts/blob/main/ofl/sourceserif4/METADATA.pb)
- [Adobe Fonts: Source Serif 4 open-source note](https://fonts.adobe.com/fonts/source-serif-4)
- [TMDB image documentation](https://developer.themoviedb.org/docs/image-basics)
- [A24 official Everything Everywhere All at Once one-sheet](https://uk.everythingeverywhereallatonce.movie/synopsis/)
- [FilmAffinity: Oppenheimer poster and title record](https://www.filmaffinity.com/en/film294474.html)
- [TMDB: The Farewell poster gallery](https://www.themoviedb.org/movie/565310-the-farewell/images/posters)
- [Nitehawk Cinema: Decision to Leave poster](https://nitehawkcinema.com/prospectpark/movies/decision-to-leave/)
- [DisABILITY Film Festival: Sound of Metal poster](https://www.disabilityfilmfestival.be/en/program/sound-of-metal)
- [IMP Awards: Moonlight poster](https://www.impawards.com/2016/moonlight_ver3_xlg.html)
- [Rotten Tomatoes: Blue Eye Samurai key art](https://www.rottentomatoes.com/tv/blue_eye_samurai)
- [IMP Awards: Our Planet key art](https://www.impawards.com/tv/our_planet_ver2_xlg.html)
- [Plex: The Bear season one poster](https://watch.plex.tv/show/the-bear/season/1)
- [Cinobo: Drive My Car film record](https://cinobo.com/en/drive-my-car)
- [Gcores: Aftersun poster in film review](https://www.gcores.com/articles/180293)
