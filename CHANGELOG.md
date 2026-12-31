# Changelog

All notable changes to this app are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/). While the version is 0.x, a new feature
raises the minor number (0.2.0) and a fix raises the patch (0.1.1).

Every pull request that changes the app raises the version in `package.json` and adds a
section here; CI checks both. After a merge to `main` deploys, CI tags the commit `vX.Y.Z`
and publishes a GitHub release with these notes.

## [0.33.0] - 2026-12-31

### Changed

- The logo at the bottom of Settings is round, like the icon on the home screen.
- In Dutch the theme Bluebearry is called Bosbeer instead of Blauwbeer.

### Removed

- The themes Sulfur, Pawple, Ambear, Umbear and Furest. Raspbearry and Bluebearry stay, each in light and dark. If you used one of the others, the app goes back to Raspbearry.

## [0.32.1] - 2026-12-30

### Fixed

- The strip behind Android's gesture bar is black instead of dark berry red, so it goes with every theme and blends into the edge of an OLED screen. Android allows an installed app only one color there, so it can't follow the theme. The screen while the app starts has the same color. An installed app can take a day or so to pick this up.

## [0.32.0] - 2026-12-30

### Changed

- The logo in the app and the bear that celebrates the last dose of the day take the color of the theme. The icon on the home screen stays berry red.

## [0.31.0] - 2026-12-30

### Added

- Seven themes to choose from in Settings, each in light and dark: Raspbearry (the berry red of the logo), Bluebearry (the blue the app had before), Sulfur (yellow), Pawple (purple), Ambear (orange), Umbear (brown) and Furest (green). In Dutch they have names of their own: Frambeer, Blauwbeer, Goudbeer, Moerbeer, Beernsteen, Ombeer and Kruisbeer. The app starts in Raspbearry.

## [0.30.0] - 2026-12-30

### Changed

- The logo is berry red instead of blue, and its bear has a splat of ointment for a belly. The bear that celebrates the last dose of the day has the same belly and color.

## [0.29.3] - 2026-12-30

### Changed

- When you add a medicine, topical is the type that is selected at the start.
- The schedule "Tapering off" (afbouwen) is now called "In steps" (in stappen), because the steps can also go up.

## [0.29.2] - 2026-12-30

### Changed

- The tube icon is narrower, with a lower cap.

## [0.29.1] - 2026-12-30

### Changed

- When you add a medicine, topicals come first in the list of types.

## [0.29.0] - 2026-12-29

### Added

- When you log the last dose of the day on Today, the bear shows up with a random line, rubs its belly and leaves by itself after three seconds, or when you tap it. Undo keeps working in the meantime. If your phone is set to reduce motion, the bear stands still.

## [0.28.0] - 2026-12-29

### Added

- Smeerbeer speaks Dutch too. Settings has a switch between English and Nederlands. Until you choose, the app follows the language of your phone. What you logged and the backups you made stay the same in both languages.

## [0.27.0] - 2026-12-29

### Changed

- The body for topicals is now a bear, with round ears and a belly. All body parts are the same as before, so everything you logged stays where it was.
- In the week view, the numbers of the arms, hands and ankles are on the body too, instead of beside it.

## [0.26.1] - 2026-12-29

### Fixed

- The bear has more space around it in the app icon, so it fits when the home screen cuts the icon into a circle.

## [0.26.0] - 2026-12-29

### Added

- Tapering off (afbouwen) in steps: each step has its own days, moments, amounts and length in days or weeks. For example 3 tablets a day, then 2, then 1, or an ointment every day, then every other day, then on Mondays and Thursdays.
- Tapering off works for everything, also for topicals.
- Today and the week view say which step you are in, and a medicine's page lists all steps with their dates.

### Changed

- When the amount differs between days, the week view shows the total of each day.

## [0.25.0] - 2026-12-29

### Changed

- The app is now called Smeerbeer, with a bear with a hand on its belly as the logo. Your medicines, your settings and the backups you made as Doosje keep working.

## [0.24.1] - 2026-12-29

### Changed

- The button back to today or this week has no thick outline any more, and is as large as the message with "Undo".

## [0.24.0] - 2026-12-29

### Added

- The body on Today shows how often you used something: where topicals overlap, the one you used more has wider stripes, and the list next to it counts the uses, like "3× hands".

## [0.23.2] - 2026-12-29

### Changed

- The body on Today has hairlines between all its parts again, thinner than before.

## [0.23.1] - 2026-12-29

### Changed

- The body on Today is one shape, without gaps between the parts. Only parts next to each other with different stripes have a thin line between them.
- Colored body parts have no outline any more, except white ones, which would look like a hole in the body.
- In the week view and on a medicine's page, body parts used only a few times have a stronger color.

## [0.23.0] - 2026-12-28

### Added

- Today ends with one body that shows where you used your topicals, patches and injections that day, each in its own color. A part with more than one gets stripes in all their colors.

## [0.22.3] - 2026-12-28

### Changed

- "Taken" is only said about pills and liquids. For everything else, such as an ointment or floss, it's "used", and for a mix of both it's "done". The count at the top of Today always says "done".
- The handle of the "Interdental" icon is straighter.

## [0.22.2] - 2026-12-28

### Changed

- The explanation below "By medicine" in the week view shows the circles themselves with a short name, only for what occurs in that week.

## [0.22.1] - 2026-12-28

### Changed

- The "Soft pick" icon for teeth is now called "Interdental", since it stands for interdental brushes too. What you added before stays as it is.

## [0.22.0] - 2026-12-28

### Added

- **Teeth** as a type, for soft picks, floss and toothbrushes. Each has its own icon, and there is a size instead of a strength. It starts under Body care.

## [0.21.1] - 2026-12-27

### Fixed

- Tapping a "Whenever you like" medicine on Today shows what you logged that day, where you can look at it, change it or remove it. The plus button logs a new use. While nothing is logged yet, tapping the medicine still logs the first one.

## [0.21.0] - 2026-12-27

### Added

- When everything of a moment on Today is taken or skipped, it folds into one line with a check and small icons. Tap it to see the details again. Right after it folds, you can undo or change the last one.

### Changed

- The explanation below "By time of day" is shorter: only the marks used in that week, each with its own sample, and no two-color circle.

## [0.20.0] - 2026-12-27

### Added

- Swipe right in the week view for the week before, and left for the next one, like the days on Today.
- On an earlier day or in another week, a button above the tabs takes you straight back to today or this week.

## [0.19.1] - 2026-12-27

### Changed

- Uses of an as-needed medicine are a circle in its own color with the number in it, and a dash on days without any. This goes for the week view and the history on a medicine's page.

### Fixed

- Numbers and signs in the small circles of the week view are exactly in the middle.

## [0.19.0] - 2026-12-27

### Added

- **Categories:** each item is a medicine, a supplement or body care (such as sunscreen or lip balm). Medicines and Inventory show them in groups. What you already had starts as a medicine; edit it to change that.
- **Your own order:** the arrows at the top of Medicines let you drag items into the order you like, within each category. Today, Week and Inventory follow it.

### Changed

- Medicines is no longer grouped by schedule, and Inventory no longer starts with what expires first. Dates that need attention are still red.

## [0.18.0] - 2026-12-26

### Added

- **History on a medicine's page:** the last four weeks with the same circles as in the week view, and earlier weeks if there are any. Tap a circle to see or correct it.
- Tapping a date at the top of the week view opens the list of that day, to check off or correct.
- Swipe right on Today for the day before, and left to come back.

### Changed

- Settings on Today is a cog at the far right, and it stays there when you look at an earlier day.

### Removed

- The line "What's Inname?" in Settings.

### Fixed

- The hints below the week view say what you can tap: a circle, a number, an icon or a date.
- The list of medicines also shows how many packages there are when it's only one.

## [0.17.0] - 2026-12-26

### Added

- **Earlier days on Today:** the arrows at the top go back a day at a time, to check off or correct what was planned then.
- **A schedule that started earlier:** with a start date in the past, you can log the days since then. Doses you don't fill in from before you added the schedule stay empty, not missed.

## [0.16.0] - 2026-12-26

### Changed

- Tapping a logged dose on Today opens its details instead of clearing it, so body parts don't get lost. "Remove this log" in the details clears it, with an undo.
- Changing a logged use to skipped in the week view offers an undo too.
- Body parts have shorter names in lists: "Knees" for both knees, and "Left leg", "Arms" or "Back" when all of its parts are covered.

## [0.15.0] - 2026-12-26

### Added

- Inventory shows which packages are opened, and since when.
- The week view highlights the whole column of today.
- **Mark as opened today:** a button on a package, so you don't have to edit it.

### Changed

- The week view by time of day has the same background as by medicine, with thin lines between the times of day instead of a block for each day.
- Opened packages of a medicine come first, with the emptiest on top.
- Unopened packages with the same details are one line with a number, such as ×3. Opening or changing one takes it out of the group.

## [0.14.0] - 2026-12-26

### Added

- **Marks in the week view by time of day:** a check for taken, an exclamation mark for missed and a minus for skipped, instead of only fading and rings. The legend says "Not taken yet" instead of "Still in the box".
- **Whenever you like, in the same view:** a row with the medicines you used outside a schedule, on the days you did. A number shows more than one use.

### Changed

- Medicines to use whenever you like are at the end of the list on Today, over the full width, so long names fit and everything scrolls together.
- In the week view, "Box" is now called "By time of day".
- Tapping a planned dose on a later day in the week view shows it, without buttons to log it.

## [0.13.0] - 2026-12-26

### Added

- **Where, in the week view:** under the medicines, a body figure for each ointment, patch and injection shows where you used it that week.

### Changed

- The more often a body part was used, the stronger its color, also on the medicine's own page.

## [0.12.0] - 2026-12-26

### Added

- **More types of medicine**, each with its own icon:
  - Nasal spray, counted in sprays, and inhaler, counted in puffs.
  - Eye drops and ear drops. Logging one asks for left, right or both, and starts with the side of last time.
  - Patch and injection. Logging one asks for the spot on the body, and shows where the last one was.

## [0.11.0] - 2026-12-26

### Added

- **No schedule yet:** a medicine can be kept without a schedule. It has its own group in Medicines and stays in the Inventory, but isn't on Today, is never missed and can't be logged. Earlier logs stay when you take a medicine off its schedule.

## [0.10.0] - 2026-12-26

### Added

- **Packages of one medicine:** tap a medicine in the Inventory to see its packages as large items. Tap one of those to change it.

### Changed

- In the Inventory, a medicine is one item to tap, instead of a small line for each package.

## [0.9.3] - 2026-12-26

### Fixed

- **Inventory:** how full a package is stands on the same line as the package itself, also for the first one below a medicine's name. The date is below it.

## [0.9.2] - 2026-12-26

### Changed

- **Inventory:** packages of the same brand are listed right below each other, with a line only between brands. A package without a date no longer says "No date", and the others have "Exp" in front of it.
- How full a package is comes before its blocks, so the blocks line up.

## [0.9.1] - 2026-12-26

### Changed

- New icons for the Today and Week tabs: a check in a circle and a calendar.

## [0.9.0] - 2026-12-26

### Changed

- **Inventory** has its own tab at the bottom, instead of a switch in Medicines. It shows one item per medicine, with all its packages below each other, the one to use first on top.
- Where an ointment was used: the numbers are a little smaller, those for the shoulders are beside the figure, and the neck reaches a little into the chest so its number fits.

### Fixed

- On the body figure, filling an upper or lower part of an arm or leg no longer outlines the whole body.

## [0.8.1] - 2026-12-26

### Changed

- The brand of a package is a plain text field again, without buttons for earlier brands. It still starts with the brand of the package you added last for that medicine.

### Fixed

- On the body figure, the neck runs straight up behind the head, without the odd edge between them.

## [0.8.0] - 2026-12-26

### Added

- **Add another like this:** a button on each package, trashed ones too, that starts a new package with the same brand, place and "use within" period. Only the expiry date is left to fill in.
- **Several at once:** when you add a package you can say how many identical ones you have.

### Changed

- A new package starts with the brand, place and "use within" period of the one you added last for that medicine. Brands you used before are buttons, so you don't have to type them again.

## [0.7.0] - 2026-12-26

### Added

- **Earlier logs:** tap any log on a medicine's page to see and change its details: taken or skipped, the time, the amount, and for ointments the body parts on the figure. The body parts can also be changed from the week view.

### Changed

- On the body figure, the body parts where you used an ointment have the color of the lid in its icon.

### Fixed

- The strip behind Android's gesture bar has the color of the tab bar in dark mode, instead of bright blue. An installed app can take a while to pick this up.

## [0.6.0] - 2026-12-26

### Changed

- **Icons:** simpler, bolder shapes with one outline around the whole shape and larger letters. Oval and rectangular tablets now lie straight.
- **Colors:** the same twelve colors, further apart so they are easier to tell from each other. Medicines you already added move to the new version of their color.

## [0.5.0] - 2026-12-26

### Added

- **Friendly name:** give a medicine with a long or complex name a name of your own. The app shows it everywhere, with the full name on the medicine's own page.

### Changed

- Correcting a dose in the week view no longer has a "Not yet" or "Missed" button. A logged dose has a "Clear" link instead.
- The expiry date of a package asks for a month and a year. You can add a day if one is printed.

### Fixed

- Choosing "Earlier" for when a package was opened brings up the date picker, and so does a tap anywhere in a date or time field.

## [0.4.0] - 2026-12-26

### Added

- **Amount used:** change how much you took of a logged dose, for example one of two tablets. Tap its time on Today or on the medicine's page, or tap the day in the week view. The week shows a half dot when it was less than planned.

## [0.3.0] - 2026-12-26

### Changed

- "Schedule is optional" and "Also use whenever you like" are separate switches. A schedule can now be optional without allowing extra uses. Medicines you already added keep their settings.
- The week view shows optional doses with a dashed line, as on Today. A skipped dose now has a minus.

## [0.2.0] - 2026-12-26

### Added

- **Time of use:** every logged dose and extra use has a time. It is set to now, and you can change it on Today, in the week view and on the medicine's page. For ointments you can set it right where you pick the body parts. Doses you add for an earlier day start without a time.
- **Backup:** Settings can save everything to a file, and restore it on this or another phone. Restoring replaces what is there, with an undo.
- **Optional schedules:** when a medicine can be used whenever you like, its scheduled doses are optional. They stay on Today, are never marked as missed and don't count in the day's progress. Switch off "Schedule is optional" on the schedule screen to keep a routine required.
- **Letter color:** choose the color of the letters on a medicine's icon. Automatic stays the default.

### Changed

- New, softer icon colors. Medicines you already added move to the matching new color.
- The week opens on "By medicine"; the box is the second tab.

### Fixed

- The week view shows the letters on a medicine's icon, and its icons are larger.

## [0.1.0] - 2026-12-25

### Added

- **Today:** a list of today's doses by moment, one tap to log, with quick logging for medicines you can use at any time.
- **Week:** the week as a pill box or as a row per medicine. Tap a day to correct it. Doses that weren't logged count as missed once the day is over.
- **Medicines:** pills, liquids (ml or drops) and topicals, each with its own two-color icon and up to two letters on it.
- **Schedules:** every day, certain days, alternating, tapering off, or as needed, for any time, morning, lunchtime, dinner and bedtime.
- **Body parts:** logging a topical asks where you used it, and its page shows where it was used in the last seven days.
- **Packages:** place, brand, expiry, a "use within" period after opening, a rough level, and marking one as trashed. The overview puts the soonest date first.
- **Settings:** light, dark or the same as the phone, and an update check.
- Works offline and can be installed on the home screen. All data stays on the device.
