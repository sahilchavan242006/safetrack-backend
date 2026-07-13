export default async function handler(req, res) {
  const { targetUid, requesterUid, action } = req.query;

  if (!targetUid || !requesterUid || !action) {
    return res.status(400).send("Missing parameters");
  }

  const status = action === "accept" ? "accepted" : "rejected";
  const dbBase = "https://safetrack-5521d-default-rtdb.asia-southeast1.firebasedatabase.app";

  // Update tracking_requests status
  await fetch(`${dbBase}/tracking_requests/${targetUid}/${requesterUid}/status.json`, {
    method: "PUT",
    body: JSON.stringify(status)
  });

  // Also update the requester's savedContacts status entry
  await fetch(`${dbBase}/users/${requesterUid}/savedContacts/${targetUid}/status.json`, {
    method: "PUT",
    body: JSON.stringify(status)
  });

  res.setHeader("Content-Type", "text/html");

  if (action !== "accept") {
    return res.send(`
      <html><body style="font-family:sans-serif;text-align:center;padding:40px;">
        <h2>❌ Rejected</h2>
        <p>Ata tumhi ha page band karu shakta.</p>
      </body></html>
    `);
  }

  // For accept: ask browser for location, then save it to Firebase, then show result
  res.send(`
    <html>
      <body style="font-family:sans-serif;text-align:center;padding:40px;">
        <h2 id="msg">✅ Accepted! Location share karat aahot...</h2>
        <p id="sub" style="color:#666;">Location permission dyaycha popup yeil, "Allow" dabaa.</p>
        <script>
          const dbBase = "${dbBase}";
          const targetUid = "${targetUid}";

          function saveLocation(lat, lng) {
            fetch(dbBase + "/users/" + targetUid + "/location.json", {
              method: "PUT",
              body: JSON.stringify({
                latitude: lat,
                longitude: lng,
                timestamp: Date.now()
              })
            }).then(() => {
              document.getElementById("msg").innerText = "✅ Accepted ani Location save zala!";
              document.getElementById("sub").innerText = "Ata tumhi ha page band karu shakta.";
            }).catch(() => {
              document.getElementById("sub").innerText = "Location save karayla error aala, pan request accept zaliy.";
            });
          }

          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              (pos) => saveLocation(pos.coords.latitude, pos.coords.longitude),
              (err) => {
                document.getElementById("sub").innerText =
                  "Location permission nakarli gel. Request accept zaliy, pan location share zala nahi. Tumhi app madhun 'Start Tracking' dabun location share karu shakta.";
              }
            );
          } else {
            document.getElementById("sub").innerText = "Ha browser location support karat nahi.";
          }
        </script>
      </body>
    </html>
  `);
}
