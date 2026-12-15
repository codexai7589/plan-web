/* OpenCV (cv2) side course: 16 lessons in 3 parts, each part shown on its plan week (#/opencv).
 *
 * parts:   { n, t, wk (week key that shows the part), why }
 * spine:   the full courses, { id (library.js), best }
 * lessons: { id, part, t, learn (Markdown), code (Python), v: [library.js ids, play in the site],
 *            at: [[library.js id, start second, chapter]], fcc (freeCodeCamp course section names),
 *            ex (Markdown exercise), trap: [pitfalls], docs: [[label, url]], dq: [design ids],
 *            c: [concept ids], cards: [questions of cards in cards.js] }
 *
 * Sources: chapter start times ("at") are the ones the author of the 3-hour course lists for that video in
 * github.com/murtazahassan/Learn-OpenCV-in-3-hours; freeCodeCamp section names come from the course outline
 * in github.com/jasmcaus/opencv-course. Every video was checked with YouTube's oEmbed (title and channel).
 * scripts/validate.mjs checks ids, weeks, videos, links, designs, concepts and card questions.
 */
window.PLAN = window.PLAN || {};

PLAN.opencv = {
  parts: [
    { n: 1, t: "cv2 essentials", wk: "12", why: "Images as arrays, video loops, drawing, resizing, color, filters and edges: the tools every vision project uses to load data, augment it and look at what a model does. Do it alongside week 12 (CNNs): you write convolution by hand here, then inside your CNN." },
    { n: 2, t: "Shapes, features and geometry", wk: "13", why: "Contours, Hough, keypoints, homography, calibration and motion: the classical vision behind document scanners, panoramas, AR, robotics and video analytics. Use review week 13 only if you're caught up (review weeks are your buffer first), or any light week. Do all of it if your spike is vision, robotics, autonomous driving or AR." },
    { n: 3, t: "OpenCV in deep-learning pipelines", wk: "49", why: "Preprocessing that matches training, running ONNX models with `cv2.dnn`, real-time loops and a capstone. Pairs with week 49 (ViT, CLIP and object detection: IoU, NMS, mAP)." },
  ],

  spine: [
    { id: "WQeoO7MI0Bs", best: "**Recommended spine.** Short chapters (images, webcam, five basic functions, crop and resize, drawing, warp perspective, color detection, contours, face detection), then three projects: a virtual painter, a document scanner and a number-plate detector. The lessons below jump to the exact chapter, using the start times from the author's own course notes." },
    { id: "oXlwWbU8l2o", best: "The most thorough on the basics: reading, resizing, drawing, transformations, contours, color spaces, channels, blurring, bitwise operations, masking, histograms, thresholds and edges; then Haar-cascade face detection, LBPH face recognition and a deep-learning capstone (a Simpsons character classifier). Each lesson names the matching section." },
    { id: "01sAkU_NvOY", best: "After the basics: hand tracking, pose estimation, face detection and face mesh with Google's MediaPipe, each built as a reusable module, then projects on top. Used in lesson 15." },
    { id: "1EJ84QqkxWc", best: "The theory behind the calls: a lecture series on how vision works (convolution, edges, interest points, stitching, calibration, tracking). Lessons 6 to 13 link the matching lectures." },
    { id: "eDIj5LuIL4A", best: "Another 3-hour beginner course, if you prefer a different teacher." },
    { id: "N81PCpADwKQ", best: "Slow and complete: a reference when one topic needs more time, not a spine." },
  ],

  lessons: [
    /* ---------------------------------------------------------------- Part 1 · cv2 essentials */
    {
      id: "arrays", part: 1, t: "Images are NumPy arrays",
      learn: "OpenCV reads an image into a NumPy array of shape `(H, W, 3)`, dtype `uint8`, in **BGR** order, not RGB. Everything after that is array work: slicing crops, arithmetic changes brightness, `img.astype(np.float32) / 255` gives model-ready floats. Get this right and most \"my model sees garbage\" bugs disappear.",
      code: `import cv2, numpy as np

img = cv2.imread("cat.jpg")                  # BGR, uint8, shape (H, W, 3); None if the path is wrong
assert img is not None, "check the path"
print(img.shape, img.dtype)                   # e.g. (480, 640, 3) uint8
gray = cv2.imread("cat.jpg", cv2.IMREAD_GRAYSCALE)    # shape (H, W)
rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)    # for matplotlib, PIL and torchvision
crop = img[100:300, 200:400]                  # rows (y) first, then columns (x)
cv2.imwrite("crop.png", crop)
cv2.imwrite("small.jpg", crop, [cv2.IMWRITE_JPEG_QUALITY, 50])
cv2.imshow("cat", img); cv2.waitKey(0); cv2.destroyAllWindows()   # desktop only`,
      v: ["WQeoO7MI0Bs", "oXlwWbU8l2o"],
      at: [["WQeoO7MI0Bs", 137, "Introduction to images"], ["WQeoO7MI0Bs", 549, "Read images, video and webcam"]],
      fcc: "Reading Images and Video",
      ex: "Load any photo. Print its shape and dtype, then show it with matplotlib twice: once as loaded (blue and red look swapped) and once after `cvtColor` to RGB. Crop the center half, save it as PNG and as JPEG at quality 50, and compare the file sizes. **Done when** you can explain why the first plot looked wrong.",
      trap: [
        "`cv2.imread` returns `None` instead of raising when the path is wrong; the error shows up later as `'NoneType' object has no attribute 'shape'`.",
        "Arrays index as `img[y, x]` (row, column), but cv2 functions take points as `(x, y)`.",
        "`cv2.imshow` needs a desktop window. In Jupyter or Colab use matplotlib (Colab also has `cv2_imshow` in `google.colab.patches`); on a server install `opencv-python-headless`.",
      ],
      docs: [["GUI features in OpenCV: images, video, drawing", "https://docs.opencv.org/4.x/dc/d4d/tutorial_py_table_of_contents_gui.html"]],
      cards: ["cv2.imread: what comes back, and the two traps?"],
    },
    {
      id: "video", part: 1, t: "Video, webcam and the frame loop",
      learn: "A video is a stream of frames you pull one at a time with `cv2.VideoCapture`. The same loop reads a file, a webcam (index `0`) or a network camera URL. You'll use it to sample frames for a dataset, run a model on a stream and write annotated output with `cv2.VideoWriter`.",
      code: `cap = cv2.VideoCapture("clip.mp4")           # or 0 for the webcam
fps = cap.get(cv2.CAP_PROP_FPS)
w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)); h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
out = cv2.VideoWriter("out.mp4", cv2.VideoWriter_fourcc(*"mp4v"), fps, (w, h))   # size is (width, height)
i = 0
while True:
    ok, frame = cap.read()                    # ok is False at the end of the file
    if not ok:
        break
    if i % 10 == 0:
        cv2.imwrite(f"frames/{i:06d}.jpg", frame)   # every 10th frame, for a dataset
    out.write(frame)
    i += 1
cap.release(); out.release()`,
      v: ["WQeoO7MI0Bs", "oXlwWbU8l2o"],
      at: [["WQeoO7MI0Bs", 549, "Read images, video and webcam"]],
      fcc: "Reading Images and Video; Resizing and Rescaling Images and Video Frames",
      ex: "Write `sample_frames(path, every_n, out_dir)` that saves every n-th frame and returns how many it saved. Then time the loop in frames per second: as is, without `imwrite`, and with a `cv2.resize` to 224×224 added. **Done when** you can say which step is the bottleneck.",
      trap: [
        "`VideoWriter` quietly writes an empty or broken file when the frames don't match the `(width, height)` you gave it, or the codec isn't available.",
        "`cv2.imwrite` returns `False` instead of raising when the folder doesn't exist: create it first and check the return value.",
        "`CAP_PROP_FPS` and the frame count come from metadata and can be 0 or wrong for webcams and streams; measure FPS yourself.",
      ],
      docs: [["GUI features in OpenCV: images, video, drawing", "https://docs.opencv.org/4.x/dc/d4d/tutorial_py_table_of_contents_gui.html"]],
    },
    {
      id: "draw", part: 1, t: "Drawing: annotate what your model sees",
      learn: "Every vision project ends with drawing: boxes, labels, keypoints, masks. You'll use these calls to debug detectors and segmenters, to make figures for your write-ups and to spot label errors in datasets. Points are integer pixels `(x, y)`; colors are BGR tuples.",
      code: `vis = img.copy()                                         # never draw on the array you feed the model
x1, y1, x2, y2 = 50, 40, 210, 220
cv2.rectangle(vis, (x1, y1), (x2, y2), (0, 255, 0), 2)   # green box, 2 px
cv2.putText(vis, "cat 0.92", (x1, y1 - 8), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
cv2.circle(vis, (120, 130), 4, (0, 0, 255), -1)          # filled red keypoint

mask = np.zeros(img.shape[:2], np.uint8); mask[60:200, 70:190] = 1
overlay = vis.copy(); overlay[mask == 1] = (255, 0, 0)   # blue where the mask is
vis = cv2.addWeighted(overlay, 0.4, vis, 0.6, 0)         # 40% mask, unchanged elsewhere`,
      v: ["WQeoO7MI0Bs", "oXlwWbU8l2o"],
      at: [["WQeoO7MI0Bs", 2052, "Draw shapes and text"], ["WQeoO7MI0Bs", 3004, "Join several images into one display"]],
      fcc: "Drawing Shapes and Placing text on images",
      ex: "Write `draw_detections(img, boxes, labels, scores)`: one color per class, the label and score above each box, kept inside the image when a box touches the top edge. Then `overlay_mask(img, mask, color, alpha)`. Try both on five images with made-up boxes. **Done when** both work on any image size.",
      trap: [
        "Points must be Python ints: recent OpenCV versions reject floats in `cv2.rectangle` with a confusing \"can't parse\" error. Cast with `int(...)`.",
        "Drawing changes the array in place: draw on `img.copy()`, or the boxes end up in the tensor you feed the model.",
        "Colors are BGR: `(0, 0, 255)` is red.",
      ],
      docs: [["Basic drawing", "https://docs.opencv.org/4.x/d3/d96/tutorial_basic_geometric_drawing.html"]],
    },
    {
      id: "resize", part: 1, t: "Resize, crop, rotate and letterbox",
      learn: "Models want fixed sizes; images don't come that way. Learn the interpolation choices (`INTER_AREA` to shrink, `INTER_LINEAR` or `INTER_CUBIC` to enlarge), rotation with an affine matrix, and **letterboxing**: resize keeping the aspect ratio, then pad, which is how YOLO-style detectors prepare their input. The part people get wrong is mapping boxes back to the original image.",
      code: `small = cv2.resize(img, (224, 224), interpolation=cv2.INTER_AREA)   # size is (width, height)
h, w = img.shape[:2]
M = cv2.getRotationMatrix2D((w / 2, h / 2), 15, 1.0)                 # center, degrees, scale
rot = cv2.warpAffine(img, M, (w, h), borderMode=cv2.BORDER_REFLECT)

def letterbox(img, size=640, color=(114, 114, 114)):
    h, w = img.shape[:2]
    r = min(size / h, size / w)
    nh, nw = round(h * r), round(w * r)
    top, left = (size - nh) // 2, (size - nw) // 2
    resized = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_LINEAR)
    out = cv2.copyMakeBorder(resized, top, size - nh - top, left, size - nw - left,
                             cv2.BORDER_CONSTANT, value=color)
    return out, r, (left, top)    # back to the original: x = (x_lb - left) / r, y = (y_lb - top) / r`,
      v: ["WQeoO7MI0Bs", "oXlwWbU8l2o"],
      at: [["WQeoO7MI0Bs", 1651, "Crop and resize"], ["WQeoO7MI0Bs", 2699, "Warp perspective (bird's-eye view)"]],
      fcc: "Resizing and Rescaling Images and Video Frames; Image Transformations",
      ex: "Implement `letterbox` and its inverse `unletterbox_boxes(boxes, r, pad)`. Test: draw a box on the original, letterbox to 640, transform the box, draw it on the letterboxed image, transform it back. **Done when** you get the original coordinates back within 1 pixel for a tall, a wide and a square image.",
      trap: [
        "`cv2.resize` takes `(width, height)`, but `img.shape` is `(height, width, channels)`.",
        "Shrinking with `INTER_LINEAR` (the default) aliases: jagged edges and moiré. Use `INTER_AREA`. Masks and label maps need `INTER_NEAREST`, or you invent class ids between labels.",
        "A plain resize to a square stretches objects; a detector trained on letterboxed images sees a different distribution if you stretch at inference.",
      ],
      docs: [["Geometric transformations of images", "https://docs.opencv.org/4.x/da/d6e/tutorial_py_geometric_transformations.html"]],
      c: ["vis-detect"],
      cards: ["cv2.resize: argument order, and which interpolation when?", "Letterbox resize: what is it, and how do boxes map back?"],
    },
    {
      id: "color", part: 1, t: "Color spaces, masks and thresholds",
      learn: "Gray, HSV and LAB make some problems easy. HSV separates color (hue) from brightness, so a color range survives shadows better than a BGR range. Thresholding turns gray into a binary mask: Otsu picks the threshold for you, adaptive thresholding handles uneven light. Masks plus bitwise operations keep, cut or combine regions.",
      code: `hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)               # H is 0–179 in OpenCV; S and V 0–255
mask = cv2.inRange(hsv, (35, 60, 60), (85, 255, 255))    # greens
only_green = cv2.bitwise_and(img, img, mask=mask)

gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
t, bw = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)   # t is Otsu's choice
ada = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                            cv2.THRESH_BINARY, 31, 5)    # block size (odd), constant
hist = cv2.calcHist([gray], [0], None, [256], [0, 256])`,
      v: ["WQeoO7MI0Bs", "oXlwWbU8l2o"],
      at: [["WQeoO7MI0Bs", 3374, "Color detection with HSV and trackbars"]],
      fcc: "Switching between Colour Spaces; Splitting and Merging Colour Channels; BITWISE operations; Masking; Histogram Computation; Thresholding/Binarizing Images",
      ex: "Build a color picker with `cv2.createTrackbar` for the six HSV bounds (the 3-hour course shows how), find the range for one object, then test it near a window and under a lamp. Separately, threshold a photo of a printed page three ways (global, Otsu, adaptive) and keep the best. **Done when** you can say why adaptive wins on an unevenly lit page.",
      trap: [
        "OpenCV's hue runs 0–179 (degrees halved to fit a byte), not 0–359: values from a color picker need halving.",
        "Red sits at both ends of the hue range, so it needs two ranges joined with `cv2.bitwise_or`.",
        "Thresholds expect a single-channel 8-bit image: convert to gray first.",
      ],
      docs: [["Image processing in OpenCV: color spaces, thresholds, smoothing, morphology", "https://docs.opencv.org/4.x/d2/d96/tutorial_py_table_of_contents_imgproc.html"]],
      cards: ["HSV in OpenCV: the ranges, and why use it for color masks?"],
    },
    {
      id: "filters", part: 1, t: "Filters and convolution",
      learn: "A filter slides a small kernel over the image: the same operation your CNN learns in week 12, with hand-designed kernels instead of learned ones. Box and Gaussian blur average neighbours (Gaussian weights the center more), median removes salt-and-pepper noise, bilateral smooths while keeping edges. `cv2.filter2D` applies any kernel you write.",
      code: `blur = cv2.GaussianBlur(img, (5, 5), 0)          # sigma 0: computed from the kernel size
med = cv2.medianBlur(img, 5)                      # best on salt-and-pepper noise
smooth = cv2.bilateralFilter(img, 9, 75, 75)      # smooths flat areas, keeps edges
sharpen = np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]], np.float32)
sharp = cv2.filter2D(img, -1, sharpen)            # -1: same depth as the input

def conv2d(x, k):        # yours: same output size, correlation like filter2D, reflect-101 borders
    kh, kw = k.shape
    xp = np.pad(x.astype(np.float32), ((kh // 2,) * 2, (kw // 2,) * 2), mode="reflect")
    out = np.zeros(x.shape, np.float32)
    for i in range(kh):
        for j in range(kw):
            out += k[i, j] * xp[i:i + x.shape[0], j:j + x.shape[1]]
    return out`,
      v: ["0OHRJMNKhX0", "oXlwWbU8l2o", "WQeoO7MI0Bs"],
      at: [["WQeoO7MI0Bs", 1021, "Five basic functions: gray, blur, edges, dilate, erode"]],
      fcc: "Blurring",
      ex: "Write `conv2d` from a blank file and check it against `cv2.filter2D` on a float32 gray image with `np.allclose`. Flip the kernel and explain why `filter2D` and true convolution differ only for asymmetric kernels. Bonus that ties to week 12: rewrite it as im2col plus one matrix multiply and compare the speed.",
      trap: [
        "`cv2.filter2D` computes correlation, not convolution: the kernel isn't flipped (the OpenCV docs say so). It only matters for asymmetric kernels.",
        "Filtering a `uint8` image clips negative values and values above 255: use a float32 input (or `ddepth=cv2.CV_32F`) for edge kernels.",
        "Kernel sizes for `GaussianBlur` and `medianBlur` must be odd.",
      ],
      docs: [["Image processing in OpenCV: color spaces, thresholds, smoothing, morphology", "https://docs.opencv.org/4.x/d2/d96/tutorial_py_table_of_contents_imgproc.html"]],
      c: ["la-conv", "nn-cnn"],
      cards: ["cv2.filter2D vs a CNN's convolution layer: what's the same and what differs?"],
    },
    {
      id: "edges", part: 1, t: "Edges: Sobel, Laplacian and Canny",
      learn: "Edges are where intensity changes fast: large gradients. Sobel estimates the x and y derivatives with small kernels, and magnitude and direction follow. Canny adds smoothing, non-maximum suppression (one-pixel-wide edges) and hysteresis with two thresholds (a weak edge survives only if it connects to a strong one). Watch the two Computerphile videos, then the lecture for the theory.",
      code: `gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)    # d/dx
gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)    # d/dy
mag, ang = cv2.cartToPolar(gx, gy, angleInDegrees=True)
lap = cv2.Laplacian(gray, cv2.CV_32F)
edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 50, 150)   # low and high thresholds`,
      v: ["uihBwtPIBxM", "sRFM5IEqR2w", "G8yp6f9V_6c"],
      at: [["WQeoO7MI0Bs", 1021, "Five basic functions: gray, blur, edges, dilate, erode"]],
      fcc: "Advanced Edge Detection",
      ex: "Compute the Sobel magnitude with your `conv2d` from lesson 6 and compare it with `cv2.Sobel`. Then run Canny with (low, high) = (10, 30), (50, 150) and (150, 300) on one photo and describe what each keeps. **Done when** you can explain hysteresis in two sentences without notes.",
      trap: [
        "With `cv2.CV_8U` as the Sobel output depth, every negative gradient is clipped to 0 and half the edges vanish. Use `CV_32F` or `CV_16S`, then take the absolute value.",
        "Canny wants an 8-bit single-channel image. Blur first, or noise becomes edges.",
        "Start with high:low between 2:1 and 3:1, the ratio Canny recommended, then tune.",
      ],
      docs: [["Canny edge detection", "https://docs.opencv.org/4.x/da/d22/tutorial_py_canny.html"]],
      cards: ["Canny edge detector: the four steps", "Sobel with a uint8 output: what goes wrong?"],
    },

    /* ---------------------------------------------------------------- Part 2 · shapes, features and geometry */
    {
      id: "contours", part: 2, t: "Morphology, contours and connected components",
      learn: "After thresholding you get blobs. Morphology cleans them: erosion shrinks, dilation grows, opening (erode, then dilate) removes specks, closing (dilate, then erode) fills holes. Contours trace each blob's outline so you can measure it: area, bounding box, perimeter, a simplified polygon. Connected components label every blob in one call, with stats. Classical pipelines use these to count objects, find documents and pre-label data.",
      code: `k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
clean = cv2.morphologyEx(bw, cv2.MORPH_OPEN, k)        # remove specks
clean = cv2.morphologyEx(clean, cv2.MORPH_CLOSE, k)    # fill small holes
contours, _ = cv2.findContours(clean, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)   # OpenCV 4: two values
for c in contours:
    if cv2.contourArea(c) < 100:
        continue
    x, y, w, h = cv2.boundingRect(c)
    poly = cv2.approxPolyDP(c, 0.02 * cv2.arcLength(c, True), True)   # 4 points: a quadrilateral
n, labels, stats, centroids = cv2.connectedComponentsWithStats(clean)  # stats rows: x, y, w, h, area`,
      v: ["WQeoO7MI0Bs", "oXlwWbU8l2o"],
      at: [["WQeoO7MI0Bs", 4537, "Contour and shape detection"]],
      fcc: "Contour Detection",
      ex: "Photograph 10 to 20 coins (or similar objects) on a plain background. Threshold, clean with morphology, then count them two ways: contours and `connectedComponentsWithStats`. The counts should agree. Then label each shape as circle, triangle or rectangle from the vertex count of `approxPolyDP`, as the 3-hour course does.",
      trap: [
        "`findContours` finds white objects on a black background: invert the mask if your objects are dark.",
        "OpenCV 3 returned three values from `findContours` and OpenCV 4 returns two; old code fails with \"too many values to unpack\".",
        "Label 0 from `connectedComponentsWithStats` is the background.",
      ],
      docs: [["Image processing in OpenCV: color spaces, thresholds, smoothing, morphology", "https://docs.opencv.org/4.x/d2/d96/tutorial_py_table_of_contents_imgproc.html"]],
      dq: ["ml-defect"],
      cards: ["Opening vs closing (morphology): which removes specks, which fills holes?"],
    },
    {
      id: "hough", part: 2, t: "Hough transform: lines and circles",
      learn: "The Hough transform finds shapes by voting: every edge pixel votes for all the lines (or circles) that could pass through it, and peaks in the vote space are the shapes. The probabilistic version, `HoughLinesP`, returns segments directly. Classic uses: lane lines, document edges, coins, gauges.",
      code: `edges = cv2.Canny(gray, 50, 150)
lines = cv2.HoughLinesP(edges, rho=1, theta=np.pi / 180, threshold=50,
                        minLineLength=40, maxLineGap=10)       # None when nothing is found
for x1, y1, x2, y2 in (lines[:, 0] if lines is not None else []):
    cv2.line(vis, (int(x1), int(y1)), (int(x2), int(y2)), (0, 0, 255), 2)
circles = cv2.HoughCircles(cv2.medianBlur(gray, 5), cv2.HOUGH_GRADIENT, dp=1.2, minDist=30,
                           param1=150, param2=40, minRadius=10, maxRadius=80)`,
      v: ["XRBc_xkZREg", "imgUGgFTLTk"],
      ex: "Lane lines: on a dashcam frame, run Canny, keep a trapezoid in front of the car with a mask (`cv2.fillPoly` plus `bitwise_and`), run `HoughLinesP`, split the segments by slope into left and right and fit one line per side. Run it on a video with the loop from lesson 2. **Done when** the lines hold on a straight road and you can name where it fails (curves, shadows, worn paint).",
      trap: [
        "`HoughLinesP` returns `None`, not an empty array, when it finds nothing: check before you loop.",
        "The vote threshold depends on image size and edge density: re-tune it when the resolution changes.",
        "Hough needs a binary edge image: run Canny (or a threshold) first.",
      ],
      docs: [["Hough line transform", "https://docs.opencv.org/4.x/d9/db0/tutorial_hough_lines.html"], ["Hough circle transform", "https://docs.opencv.org/4.x/d4/d70/tutorial_hough_circle.html"]],
      cards: ["Hough transform: how does voting find lines?"],
    },
    {
      id: "features", part: 2, t: "Interest points, descriptors and matching",
      learn: "To relate two images (stitching, tracking, AR, visual localization) you find distinctive points and describe their neighbourhoods. Harris and Shi-Tomasi find corners; SIFT finds keypoints that survive scale and rotation and describes them with float vectors; ORB is the fast binary alternative. Match descriptors by brute force (Hamming distance for ORB, L2 for SIFT) and keep only confident matches with Lowe's ratio test.",
      code: `orb = cv2.ORB_create(nfeatures=2000)
k1, d1 = orb.detectAndCompute(gray1, None)
k2, d2 = orb.detectAndCompute(gray2, None)
bf = cv2.BFMatcher(cv2.NORM_HAMMING)              # SIFT: cv2.SIFT_create() with cv2.NORM_L2
pairs = bf.knnMatch(d1, d2, k=2)
good = [m for m, n in (p for p in pairs if len(p) == 2) if m.distance < 0.75 * n.distance]   # ratio test
vis = cv2.drawMatches(img1, k1, img2, k2, good[:50], None,
                      flags=cv2.DrawMatchesFlags_NOT_DRAW_SINGLE_POINTS)
corners = cv2.goodFeaturesToTrack(gray1, maxCorners=200, qualityLevel=0.01, minDistance=10)   # Shi-Tomasi`,
      v: ["wcqbiHonfbo", "imgUGgFTLTk"],
      ex: "Take two photos of the same desk from different angles. Match ORB features with and without the ratio test, count the matches and draw both. Repeat with SIFT and compare match quality and speed (`time.perf_counter`). **Done when** you can say when you'd pick ORB (real time, on device) and when SIFT (accuracy, big changes in viewpoint or scale).",
      trap: [
        "Use Hamming distance for binary descriptors (ORB, BRIEF) and L2 for float ones (SIFT): the wrong norm quietly gives bad matches.",
        "`knnMatch` can return fewer than two neighbours for a point: filter before unpacking.",
        "SIFT has been in the main `opencv-python` package since 4.4, after its patent expired; tutorials that import it from `xfeatures2d` are older.",
      ],
      docs: [["ORB (Oriented FAST and Rotated BRIEF)", "https://docs.opencv.org/4.x/d1/d89/tutorial_py_orb.html"]],
      dq: ["ml-visual-search"],
      cards: ["Lowe's ratio test: what is it, and why does it work?", "ORB vs SIFT: when do you use which?"],
    },
    {
      id: "homography", part: 2, t: "Homography and RANSAC: document scanner and stitching",
      learn: "A homography is the 3×3 matrix that maps one plane to another view of it: a page photographed at an angle, a wall, a road seen from above, or two photos taken while the camera only rotates. Four point pairs determine it. With noisy matches, RANSAC fits it to random minimal sets and keeps the model most points agree with. It is the core of document scanners, panoramas and planar AR overlays.",
      code: `src = np.float32([k1[m.queryIdx].pt for m in good]).reshape(-1, 1, 2)
dst = np.float32([k2[m.trainIdx].pt for m in good]).reshape(-1, 1, 2)
H, inliers = cv2.findHomography(src, dst, cv2.RANSAC, 5.0)      # 5 px reprojection threshold
warped = cv2.warpPerspective(img1, H, (img2.shape[1], img2.shape[0]))

# document scanner: 4 page corners ordered TL, TR, BR, BL → a flat page with A4 proportions
corners = np.float32([[120, 80], [530, 95], [560, 700], [90, 690]])
W, Hp = 600, int(600 * 1.414)
M = cv2.getPerspectiveTransform(corners, np.float32([[0, 0], [W, 0], [W, Hp], [0, Hp]]))
page = cv2.warpPerspective(img, M, (W, Hp))
status, pano = cv2.Stitcher_create().stitch([img1, img2])       # status 0 (cv2.Stitcher_OK) = success`,
      v: ["EkYXjmiolBg", "9D5rrtCC_E0", "MlaIWymLCD8", "jA0A2MllMPM"],
      at: [["WQeoO7MI0Bs", 2699, "Warp perspective (bird's-eye view)"], ["WQeoO7MI0Bs", 8145, "Project: document scanner"]],
      ex: "Build the document scanner: the biggest four-corner contour (lesson 8), corners in order, `getPerspectiveTransform`, `warpPerspective`, then an adaptive threshold (lesson 5). Then stitch two overlapping photos with your own ORB, ratio test and `findHomography(..., cv2.RANSAC)`, and compare with `cv2.Stitcher_create()`. **Done when** you can explain why RANSAC needs far fewer iterations when most matches are inliers.",
      trap: [
        "Corner order must match between source and destination, or the page comes out mirrored or twisted. Sort by x + y (top-left smallest, bottom-right largest) and y − x (top-right smallest, bottom-left largest).",
        "`findHomography` needs at least four pairs and returns `None` when it fails: check before warping.",
        "A homography is exact only for a plane or a purely rotating camera; close 3D scenes leave parallax ghosts in panoramas.",
      ],
      cards: ["Homography: what is it, how many points, and why RANSAC?", "RANSAC: the loop, and how many iterations?"],
    },
    {
      id: "calib", part: 2, t: "Camera calibration and pose",
      learn: "A camera maps 3D points to pixels through its intrinsics `K` (focal lengths fx, fy and principal point cx, cy) plus lens distortion; the extrinsics R, t place the camera in the world. Calibrate once with a printed chessboard, then undistort images and recover pose with `solvePnP`. Robotics, autonomous driving, AR and any measurement from images build on this, and the reprojection error tells you whether it worked.",
      code: `pattern = (9, 6)                                    # inner corners per row and column
objp = np.zeros((pattern[0] * pattern[1], 3), np.float32)
objp[:, :2] = np.mgrid[0:pattern[0], 0:pattern[1]].T.reshape(-1, 2) * 0.025   # 25 mm squares
obj_pts, img_pts = [], []
for gray in chessboard_grays:                        # 10+ views from varied angles
    ok, c = cv2.findChessboardCorners(gray, pattern)
    if ok:
        c = cv2.cornerSubPix(gray, c, (11, 11), (-1, -1),
                             (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 1e-3))
        obj_pts.append(objp); img_pts.append(c)
rms, K, dist, rvecs, tvecs = cv2.calibrateCamera(obj_pts, img_pts, gray.shape[::-1], None, None)
print("RMS reprojection error (px):", rms)           # aim for well under 1 px
und = cv2.undistort(img, K, dist)
ok, rvec, tvec = cv2.solvePnP(objp, img_pts[0], K, dist)    # the board's pose in view 0`,
      v: ["GUbWsXU1mac", "H5qbRTikxI4"],
      ex: "Print a chessboard (or show one on a tablet), take 15 to 20 photos with your laptop or phone camera from different angles and distances, calibrate, and report `K`, the distortion coefficients and the RMS error. Undistort a photo with straight lines near the border and compare. Then draw a 3D axis on the board in a live webcam feed with `solvePnP` and `cv2.drawFrameAxes`.",
      trap: [
        "The pattern size counts inner corners: a board of 10×7 squares is `(9, 6)`. A wrong count fails quietly (`ok` is `False`).",
        "Calibrate at the resolution you'll use: `K` scales with the image size.",
        "Views that all face the board straight on give a confident but wrong calibration: tilt the board and cover the corners of the frame.",
      ],
      docs: [["Camera calibration", "https://docs.opencv.org/4.x/dc/dbb/tutorial_py_calibration.html"], ["Camera calibration and 3D reconstruction (all calib3d tutorials)", "https://docs.opencv.org/4.x/d9/db7/tutorial_py_table_of_contents_calib3d.html"]],
      dq: ["ml-av", "ml-amazon-go"],
      cards: ["Camera intrinsics vs extrinsics: what is in K, and what does calibration give you?"],
    },
    {
      id: "motion", part: 2, t: "Motion: optical flow, background subtraction and tracking",
      learn: "Video adds time. Optical flow estimates how pixels move between frames: Lucas–Kanade tracks a sparse set of corners (it assumes small motion and constant brightness in a small window; image pyramids handle bigger motion), Farnebäck gives dense flow for every pixel. Background subtraction (MOG2) separates moving foreground from a static scene. With a detector they make trackers, counters and the video-analytics systems in the design pages.",
      code: `p0 = cv2.goodFeaturesToTrack(prev_gray, maxCorners=200, qualityLevel=0.01, minDistance=7)
p1, st, err = cv2.calcOpticalFlowPyrLK(prev_gray, gray, p0, None, winSize=(21, 21), maxLevel=3)
good_new, good_old = p1[st == 1], p0[st == 1]                # only the points that were tracked
flow = cv2.calcOpticalFlowFarneback(prev_gray, gray, None, 0.5, 3, 15, 3, 5, 1.2, 0)   # (H, W, 2)

bg = cv2.createBackgroundSubtractorMOG2(history=500, varThreshold=16, detectShadows=True)
fg = bg.apply(frame)                                          # 255 moving, 127 shadow, 0 background
fg = cv2.threshold(fg, 200, 255, cv2.THRESH_BINARY)[1]       # drop shadows before contours`,
      v: ["vbGRUU_Xj1A", "UQG1Kzv6APY"],
      ex: "A people or car counter: background-subtract a fixed-camera video (lesson 2's loop), clean the mask with morphology (lesson 8), treat contours above a minimum area as objects, match their centroids frame to frame by nearest neighbour and count crossings of a line. Then add Lucas–Kanade tracks for the corners inside each box. **Done when** you can name two failure cases (people merging, lighting changes) and how a detector plus a tracker such as ByteTrack fixes them (see the video-analytics design).",
      trap: [
        "Lucas–Kanade assumes small motion and constant brightness: fast motion needs pyramids (`maxLevel`) or re-detecting points every few frames.",
        "Background subtraction assumes a static camera; any camera motion turns the whole frame into foreground.",
        "MOG2 marks shadows as 127 by default: threshold them out before you take contours.",
      ],
      docs: [["Optical flow (OpenCV 5 tutorials)", "https://docs.opencv.org/5.0/tutorials/others/optical_flow.html"]],
      dq: ["ml-video-analytics"],
      cards: ["Lucas–Kanade optical flow: the assumptions, and how pyramids help"],
    },

    /* ---------------------------------------------------------------- Part 3 · OpenCV in deep-learning pipelines */
    {
      id: "dnn", part: 3, t: "From cv2 image to model tensor, and cv2.dnn",
      learn: "The most common bug in vision code is a preprocessing mismatch between training and serving: BGR vs RGB, HWC vs CHW, 0–255 vs 0–1, a missing mean/std normalization, stretch vs letterbox. Write the conversion once and test it. OpenCV can also run exported ONNX models with its `dnn` module, with `blobFromImage` for preprocessing and `NMSBoxes` for non-max suppression: handy for CPU or edge deployment.",
      code: `import torch
x = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
x = cv2.resize(x, (224, 224), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
x = (x - np.array([0.485, 0.456, 0.406], np.float32)) / np.array([0.229, 0.224, 0.225], np.float32)
t = torch.from_numpy(x.transpose(2, 0, 1)).unsqueeze(0)          # HWC → (1, 3, 224, 224)

net = cv2.dnn.readNetFromONNX("resnet18.onnx")                   # exported with torch.onnx.export
blob = cv2.dnn.blobFromImage(img, 1 / 255.0, (224, 224), swapRB=True)   # NCHW, RGB, 0–1, stretched
net.setInput(blob)        # no per-channel std here: for ImageNet models pass np.ascontiguousarray(t.numpy())
logits = net.forward()
keep = cv2.dnn.NMSBoxes(boxes, scores, 0.25, 0.45)               # boxes as [x, y, w, h]; kept indices`,
      v: ["oXlwWbU8l2o"],
      fcc: "Capstone: Deep Computer Vision (the Simpsons classifier)",
      ex: "Export a torchvision ResNet-18 to ONNX. Run one image through (a) PyTorch on your preprocessed tensor and (b) `cv2.dnn` on the same tensor: they should agree to about 1e-4. Then (c) torchvision's own transforms (PIL resize): close but not identical, so explain why. And (d) a wrong pipeline (BGR, no normalization): print the top-5 classes and how far off it is. **Done when** you can explain every difference you measured.",
      trap: [
        "OpenCV is BGR; torchvision and PIL are RGB. A model trained on RGB still \"works\" on BGR, just worse, which makes the bug hard to see.",
        "Resize code differs (OpenCV vs PIL, antialiasing on or off), so training with one and serving with the other shifts accuracy: use the same code path in both.",
        "`blobFromImage` stretches to the size unless `crop=True` (resize, then center crop); detectors trained on letterboxed images need your letterbox from lesson 4.",
      ],
      docs: [["YOLO models with OpenCV's dnn module", "https://docs.opencv.org/4.x/da/d9d/tutorial_dnn_yolo.html"]],
      dq: ["ml-video-analytics", "ml-defect"],
      c: ["vis-detect", "vis-cnnarch"],
      cards: ["Train/serve preprocessing mismatch in vision: the usual culprits", "cv2.dnn.blobFromImage: what does it do, and what doesn't it do?"],
    },
    {
      id: "realtime", part: 3, t: "Real-time pipelines: MediaPipe and OpenCV",
      learn: "Pretrained real-time models plus an OpenCV loop make a working demo in an afternoon: hand landmarks, body pose, face detection and face mesh. The freeCodeCamp advanced course builds each as a reusable module, then projects on top. The lesson to take away is the shape of a real-time pipeline: capture, convert, infer, post-process, draw, measure FPS, and what you drop when you can't keep up. The 3-hour course's face-detection chapter shows the classical baseline (Viola–Jones).",
      code: `import time
cap = cv2.VideoCapture(0)
prev = time.perf_counter()
while True:
    ok, frame = cap.read()
    if not ok:
        break
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)      # MediaPipe and most models expect RGB
    # result = model(rgb): landmarks or boxes, usually normalized to [0, 1]
    # x_px, y_px = int(x * frame.shape[1]), int(y * frame.shape[0])
    now = time.perf_counter(); fps = 1 / (now - prev); prev = now
    cv2.putText(frame, f"{fps:.0f} FPS", (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
    cv2.imshow("live", frame)
    if cv2.waitKey(1) & 0xFF == ord("q"):
        break
cap.release(); cv2.destroyAllWindows()`,
      v: ["01sAkU_NvOY", "8SpA_c7OlnU"],
      at: [["WQeoO7MI0Bs", 6031, "Face detection (Viola–Jones)"], ["WQeoO7MI0Bs", 6363, "Project: virtual paint"]],
      fcc: "Face Detection using Haar Cascades; Face Recognition using OpenCV's LBPHFaceRecognizer",
      ex: "Follow the hand-tracking chapter of the advanced course, then turn it into a class with `find(frame)` that returns landmarks in pixels. Build one small app on top: a finger counter, volume by pinch distance, or the virtual painter. Log FPS with and without drawing, and at 640×480 vs 1280×720. **Done when** it runs live and you can say where the milliseconds go.",
      trap: [
        "Landmarks come back normalized to [0, 1]: multiply by the width and height before drawing.",
        "`cv2.waitKey(1)` is what lets the window refresh; without it `imshow` shows nothing.",
        "The course uses MediaPipe's older Solutions API (`mp.solutions`); Google's current guide uses the Tasks API (`HandLandmarker`). The ideas carry over, the calls differ.",
      ],
      docs: [["MediaPipe hand landmarks detection guide for Python (Google)", "https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/python"]],
      dq: ["ml-ar-lenses", "ml-faceid"],
      cards: ["A real-time vision loop: the stages, and where the FPS goes"],
    },
    {
      id: "capstone", part: 3, t: "Capstone: pick one project and ship it",
      learn: "Finish with one project that chains at least four lessons. Put it on GitHub with a short README, one measured number and a GIF, and note it in your journal. Pick by your spike: robotics, autonomous driving or AR → the AR cube or lane detection; vision models → the detector demo; documents → the scanner.",
      v: ["WQeoO7MI0Bs", "jA0A2MllMPM", "8SpA_c7OlnU"],
      at: [["WQeoO7MI0Bs", 6363, "Project: virtual paint"], ["WQeoO7MI0Bs", 8145, "Project: document scanner"], ["WQeoO7MI0Bs", 10594, "Project: number plate detector"]],
      ex: "Choose one:\n\n- **Document scanner** (lessons 5, 8, 11): contour → corners → warp → adaptive threshold. The 3-hour course builds one.\n- **Lane detection on video** (2, 7, 9): Canny, a region mask, Hough, one fitted line per side, smoothed over frames.\n- **People counter** (2, 8, 13): background subtraction or a detector, centroid tracking, line crossings.\n- **AR cube on a chessboard** (12): calibrate, `solvePnP` every frame, draw a cube with `cv2.projectPoints`.\n- **Virtual painter or number-plate reader** (5, 8, 15): the 3-hour course's projects; then improve one thing and measure it.\n- **Detector demo** (4, 14): an ONNX YOLO model through `cv2.dnn` with your own letterbox and `NMSBoxes`; report FPS on CPU.\n\n**Done when** the repo has a README with how to run it, one number (FPS, or accuracy on 20 images you labeled by hand) and a GIF.",
      trap: [
        "Scope down: one working pipeline with a measured number beats three half-finished demos.",
        "Record a GIF or a short clip: people judge vision projects by what they can see.",
      ],
    },
  ],
};
