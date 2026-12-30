/**
 * A signature or a logo is stored as the image itself, never as a link: whoever controls a linked page could later change what
 * is printed on signed reports, and the server would have to fetch an address chosen by a user.
 */
export const STORED_IMAGE_PATTERN = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;

/** About 60 KB of image, which stays below the server's 100 KB request limit. The app shrinks images before sending. */
export const STORED_IMAGE_MAX_LENGTH = 80_000;
