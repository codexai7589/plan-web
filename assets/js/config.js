/* Site settings the owner can change without touching the code.
 *
 * nvidiaRelay: the address of your NVIDIA relay, so visitors only paste their own NVIDIA key into the AI tutor.
 *   Set it up once (relay/README.md: a free Cloudflare Worker, about 5 minutes), then paste its address here,
 *   e.g. "https://re-plan-nvidia-relay.your-name.workers.dev". On GitHub: open this file, click the pencil,
 *   paste the address between the quotes, Commit. The site redeploys in about a minute.
 *   Leave it empty and the tutor's NVIDIA option works only in a copy run with start.sh or start.bat.
 */
window.SITE_CONFIG = {
  nvidiaRelay: "",
};
