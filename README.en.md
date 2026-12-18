<div align="center">

# Anatomy Mirror

Stand in front of your camera and see the bones, muscles or an X-ray style view follow your body.

[العربية](README.md) &nbsp;·&nbsp; **English**

### [▶ Open the mirror](https://mohammeddal.github.io/anatomy-mirror/mirror/?lang=en&layer=dual&v=3&half=right) &nbsp;·&nbsp; [▶ Open the 3D atlas](https://mohammeddal.github.io/anatomy-mirror/?lang=en)

<img src="docs/mirror-en.png" width="100%" alt="The anatomy mirror: half the body shown as bones and half as an X-ray style view, with the controls beside it">

</div>

## The quickest way: use the link

1. Open [the mirror](https://mohammeddal.github.io/anatomy-mirror/mirror/?lang=en&layer=dual&v=3&half=right) in Chrome, Edge or Safari, on a phone or a computer. The first visit downloads about 50 MB, so use Wi-Fi.
2. Press **Start camera** and allow the camera.
3. Step back until your shoulders and hips are in the picture.

**Came from Instagram or TikTok?** Their built-in browser often blocks the camera. Open the link in Safari or Chrome instead.

## Install it on your computer

This keeps a copy on your computer that works without internet. You need [Python 3](https://www.python.org/downloads/) and a current browser. On Windows, tick **Add python.exe to PATH** when you install Python.

1. **Download** [the ZIP](https://github.com/mohammeddal/anatomy-mirror/archive/refs/heads/main.zip) and extract it. You get a folder named `anatomy-mirror-main`.
2. **Open it:**
   - **Windows:** double-click **Open on Windows**. If Windows shows a blue warning, press **More info**, then **Run anyway**.
   - **Mac:** open Terminal, type `cd ` with a space after it, drag the folder into the window and press Return. Then run:

     ```bash
     python3 serve.py --open
     ```

     The first time, your Mac may ask to install the command line developer tools. Accept, then run the command again.
   - **Linux:** run the same command inside the folder.
3. Your browser opens the mirror. **Keep the black window open** while you use it. Press Control-C there to stop.

With Git, use this in place of the ZIP:

```bash
git clone https://github.com/mohammeddal/anatomy-mirror.git
```

## How to use it

| I want to | Do this |
|---|---|
| See my body with the bones or muscles | **Start camera**, then pick a layer: Bones, Muscles, Joints, Veins, Arteries, Nerves or Lymph |
| Show the X-ray style view on half of me | **X-ray**, then **Half image**. Choose what shows on the left and right, and drag the line |
| Compare my real picture with the anatomy | **Half image**, then choose **Original** on one side |
| See the parts of the brain in colour | **Brain map** |
| Use a photo or a video | **Photo or video**. It stays on your device |
| Fix the fit | **Adjust**: body width, head size and zoom |
| Keep a picture or a clip | **Save photo** or **Record video** (up to 30 seconds, no sound) |
| Test myself | **Quiz** |
| Teach with it | **Present** gives a clean view for a class |

You can also type a request, such as "Show the lungs".

<img src="docs/brain-map.png" width="100%" alt="Brain map: the lobes of the brain in different colours inside a see-through skull">

## If something doesn't work

| Problem | Try this |
|---|---|
| The camera doesn't start | Allow the camera for the page in your browser's settings, and close other apps that use it |
| The anatomy is off my body | Face the camera in good light with shoulders and hips visible, then use **Adjust** |
| Only the face is followed | Your shoulders are out of the picture. Step back |
| The page is blank or says WebGL 2 | Update the browser and turn on hardware acceleration in its settings |
| I opened the HTML file and it's empty | Start it with the steps above. It doesn't run by opening the file directly |
| The port is busy | `python3 serve.py --open --port 9000` |

## Privacy

Your camera, photos and videos are processed in your browser and are not uploaded. There is no account and no tracking code. If you press the microphone, your browser may send your voice to its own speech service. Typing avoids that. GitHub hosts the web link and sees normal visitor information such as your IP address.

## Please know

This is a teaching illustration. It doesn't see inside your body, and it isn't a medical tool. No doctor or anatomy teacher has certified it, so check names and details with your teacher before using them in an exam or a lesson.

## Credits and licence

Made by Mohammed Dala Ali · Instagram [@mohammeddala_ali](https://www.instagram.com/mohammeddala_ali/)

Shared under [CC BY-SA 4.0](LICENSE). The models come from Anatomed, Z-Anatomy and BodyParts3D © DBCLS. [All credits and licences](NOTICE.md).
