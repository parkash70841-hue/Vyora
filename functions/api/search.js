
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const source = url.searchParams.get("source");
  const q = (url.searchParams.get("q") || "").trim().slice(0, 100);

  if (!q) {
    return Response.json(
      { error: "Enter a search term." },
      { status: 400 }
    );
  }

  try {
    if (source === "youtube") {
      if (!env.YOUTUBE_API_KEY) {
        return Response.json(
          { error: "YouTube API key is missing." },
          { status: 503 }
        );
      }

      const api = new URL(
        "https://www.googleapis.com/youtube/v3/search"
      );

      api.search = new URLSearchParams({
        part: "snippet",
        type: "video",
        videoEmbeddable: "true",
        maxResults: "18",
        q,
        key: env.YOUTUBE_API_KEY
      });

      const r = await fetch(api);
      const data = await r.json();

      if (!r.ok) {
        return Response.json(
          { error: data.error?.message || "YouTube search failed." },
          { status: r.status }
        );
      }

      const results = (data.items || []).map(v => ({
        id: v.id.videoId,
        source: "youtube",
        title: v.snippet.title,
        artist: v.snippet.channelTitle,
        image:
          v.snippet.thumbnails?.medium?.url ||
          v.snippet.thumbnails?.default?.url ||
          ""
      }));

      return Response.json({ results });
    }

    if (source === "jamendo") {
      if (!env.JAMENDO_CLIENT_ID) {
        return Response.json(
          { error: "Jamendo client ID is missing." },
          { status: 503 }
        );
      }

      const api = new URL("https://api.jamendo.com/v3.0/tracks/");

      api.search = new URLSearchParams({
        client_id: env.JAMENDO_CLIENT_ID,
        format: "json",
        limit: "18",
        search: q,
        audioformat: "mp32",
        include: "licenses"
      });

      const r = await fetch(api);
      const data = await r.json();

      if (!r.ok || data.headers?.status === "failed") {
        return Response.json(
          { error: "Independent music search failed." },
          { status: 502 }
        );
      }

      const results = (data.results || [])
        .filter(t => t.audio)
        .map(t => ({
          id: String(t.id),
          source: "jamendo",
          title: t.name,
          artist: t.artist_name,
          image: t.album_image || t.image || "",
          audio: t.audio,
          url: t.shareurl,
          license: t.license_ccurl
            ? "Creative Commons — check track licence"
            : "Licence details on creator page"
        }));

      return Response.json({ results });
    }

    return Response.json(
      { error: "Unknown music source." },
      { status: 400 }
    );

  } catch (error) {
    return Response.json(
      { error: "Music search is temporarily unavailable." },
      { status: 502 }
    );
  }
        }
