export default function RemoteHelp({ port }) {
  return (
    <details className="text-xs text-muted-foreground" data-testid="remote-help">
      <summary className="cursor-pointer text-primary">Cloudflare mein kya karna hai?</summary>
      <ol className="mt-2 list-decimal space-y-1 pl-5">
        <li>Cloudflare dashboard &gt; Networking &gt; Tunnels &gt; Create tunnel, type "Cloudflared" chunein.</li>
        <li>Windows chunein aur token copy karein (poori command paste karenge to bhi chalega). Command chalane ki zaroorat nahi.</li>
        <li>Us tunnel mein Routes &gt; Add route &gt; Published application.</li>
        <li>Hostname apna domain (jaise camera.aapkadomain.com), Service URL <b className="font-mono">http://localhost:{port}</b></li>
        <li>Neeche domain, token aur password dalkar "Chalu karein".</li>
      </ol>
      <p className="mt-2">Dhyan dein: Cloudflare ke Free/Pro/Business plan ki sharton mein live video bhejne par rok hai. Wo link rok ya band kar sakte hain.</p>
    </details>
  );
}
