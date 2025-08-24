document.getElementById("downloadBtn").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: async () => {
      try {
        // Step 0: Load jsPDF dynamically if not loaded
        if (!window.jspdf) {
          await new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = chrome.runtime.getURL("libs/jspdf.umd.min.js");
            script.onload = () => setTimeout(resolve, 50); // tiny delay to ensure loaded
            script.onerror = reject;
            document.head.appendChild(script);
          });
        }

        const { jsPDF } = window.jspdf;

        // Step 1: Get favoriteSlug from URL
        const pathParts = window.location.pathname.split("/").filter(Boolean);
        const favoriteSlug = pathParts[pathParts.length - 1];

        // Step 2: GraphQL queries
        const queryList = `
          query favoriteQuestionList($favoriteSlug: String!) {
            favoriteQuestionList(favoriteSlug: $favoriteSlug) {
              questions { titleSlug title difficulty questionFrontendId }
            }
          }`;

        const queryDetails = `
          query getQuestionDetail($titleSlug: String!) {
            question(titleSlug: $titleSlug) {
              title questionFrontendId difficulty content exampleTestcases
            }
          }`;

        const headers = { "Content-Type": "application/json" };

        // Step 3: Fetch list of questions
        const res = await fetch("https://leetcode.com/graphql", {
          method: "POST",
          headers,
          body: JSON.stringify({ query: queryList, variables: { favoriteSlug } })
        });
        const data = await res.json();
        const questions = data.data.favoriteQuestionList.questions;

        // Step 4: Fetch details for each question
        const problems = [];
        for (let q of questions) {
          const detailRes = await fetch("https://leetcode.com/graphql", {
            method: "POST",
            headers,
            body: JSON.stringify({ query: queryDetails, variables: { titleSlug: q.titleSlug } })
          });
          const detailData = await detailRes.json();
          problems.push(detailData.data.question);
        }

        // Step 5: Generate PDF
        const doc = new jsPDF();
        let y = 10;

        problems.forEach((p, i) => {
          doc.setFontSize(14);
          doc.text(`${p.questionFrontendId}. ${p.title} (${p.difficulty})`, 10, y);
          y += 10;

          doc.setFontSize(10);
          const text = p.content.replace(/<[^>]+>/g, "");
          const lines = doc.splitTextToSize(text, 180);
          doc.text(lines, 10, y);
          y += lines.length * 5 + 10;

          if (y > 270 && i !== problems.length - 1) {
            doc.addPage();
            y = 10;
          }
        });

        doc.save("leetcode_favorites.pdf");

      } catch (err) {
        console.error("Error generating PDF:", err);
        alert("Failed to generate PDF. Check console.");
      }
    }
  });
});
