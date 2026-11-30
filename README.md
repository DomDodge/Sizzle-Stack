Sizzle Stack:
a recipe app designed to make the process of shopping, checkout, and cooking meals as simple as possilbe. This app will let you store and share recipes with your friends and then when it's time to go to the store you can pick what you want to make and it will create a grocery list for you.

HIG Implementation:
- tap targets are at least 44*44px throughout the app.
- app uses consistent color themes in the constants folder and they stay the same on each page
- supports dynamic types with a list of typography set in const that can easily be changed acrossed the whole app
- Buttons, recipe cards, and grocery rows have VoiceOver labels, roles, and states, so a grocery item is read as a checkbox and says whether it is checked.
- Confirming destructive actions: "Clear List" opens an alert with a Cancel button and a red destructive Clear button, so the list can't be wiped by accident.

NEW:
- Settings tab: "My Account" is now "Settings" with a gear icon. Options are grouped into sections (Appearance, Units, Discover, Grocery List, About) with standard iOS switches, and every row is at least 44pt tall.
- No lost work: swiping the Add/Edit Recipe sheet down (or tapping Back) after typing asks "Discard recipe?" with a Keep Editing button and a red destructive Discard button.
- Deleting a folder asks first and says what happens to its recipes (they move back to the Recipes screen, nothing is deleted).
- Haptics: a recipe card gives a tick when it lifts for dragging, a tap when it moves over a folder, and a success buzz when it's dropped in.
- Drag and drop: press and hold a recipe card to lift it (it grows and casts a bigger shadow), drag it onto a folder (the folder grows and gets an outline), and the list scrolls on its own near the top or bottom edge. A hint under the folders explains the gesture.
- VoiceOver: recipe cards have the hint "Press and hold to drag into a folder", folder bars read their name and how many recipes they hold, the diet choices read as radio buttons and the allergy choices as checkboxes, with their selected state.
- Folder colors are never shown by color alone: each swatch has a name under it (Orange, Green, Blue...) and a checkmark when picked.
- The Spoonacular credit in Settings uses the link role and an "open" icon, so it's clear it leaves the app.

Material Design Implementation:
- Make touch targets at least 48*48dp. Similar to apples, I kept the buttons big and pressable
- Colors use contrast of at least 4:5:1. The colors are consistently contrasting each other
- Uses type scales and is now consistent acrossed the whole app and easy to manipulate.
- Pressable elements show the Material ripple on Android, so every tap gets a visible response that stays inside rounded corners.
- Removing a grocery item shows a snackbar at the bottom of the screen with an UNDO action that puts the item back in the same spot. It goes away on its own after 5 seconds.

NEW
- The + floating action button now opens a bottom sheet to choose between "New recipe" and "New folder". Each choice is a list item with an icon, a title, a line of supporting text, and a chevron.
- Chips: diets in Settings are choice chips (pick one), allergies are filter chips (pick any). The selected chip fills with the accent color, and Discover shows the active filters with a "Change" text button.
- Elevation: a lifted recipe card gets a deeper shadow while it's dragged, so it reads as above the rest of the screen.
- New pressables (chips, folder bars, the + sheet's rows, the photo picker) use the ripple too. On cards with a photo the ripple draws over the image.
- Color swatches in the folder form have at least a 48dp wide touch area.
- Grocery list: "Clear Checked (n)" removes just the checked items, and a setting moves checked items to the bottom of the list.
- Bottom sheets move up out of the keyboard's way when they have text fields.

Wireframe:
view wireframe.png in this same directory for this

===================================================================
        Home / Recipes                               Cart
===================================================================

+-----------------------------+     +-----------------------------+
| Sizzle Stack            (*) |     | Sizzle Stack            (*) |
+-----------------------------+     +-----------------------------+
|                             |     |                             |
|  [Q] [                   ]  |     | +-------------------------+ |
|                             |     | |                         | |
| +-------+ +-------+ +-----+ |     | +-------------------------+ |
| |       | |       | | Lime| |     | +-------------------------+ |
| | Pasta | |Cookies| | Rice| |     | |                         | |
| +-------+ +-------+ +-----+ |     | +-------------------------+ |
| +-------+ +-------+ +-----+ |     | +-------------------------+ |
| |  ...  | |  ...  | | ... | |     | |                         | |
| +-------+ +-------+ +-----+ |     | +-------------------------+ |
| +-------+ +-------+ +-----+ |     | +-------------------------+ |
| |  ...  | |  ...  | | ... | |     | |                         | |
| +-------+ +-------+ +-----+ |     | +-------------------------+ |
|                             |     | +-------------------------+ |
|                             |     | |                         | |
|                             |     | +-------------------------+ |
|                             |     |                             |
+-----------------------------+     +-----------------------------+
|   (H)        [=]        (O) |     |   (H)        [=]        (O) |
+-----------------------------+     +-----------------------------+
