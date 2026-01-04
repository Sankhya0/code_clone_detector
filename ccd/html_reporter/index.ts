import fs from "fs";
import path from "path";
import { Logger } from "../utils/common_utils/customLogger";

const logger = Logger.getInstance();

const readJSON = async (filePath: string) => {
    const content = await fs.promises.readFile(filePath, "utf8");
    return JSON.parse(content);
};

const readLines = async (filePath: string, start: number, end: number) => {
    try {
        const content = await fs.promises.readFile(filePath, "utf8");
        const lines = content.split("\n");
        return lines.slice(start, end + 1);
    } catch (err) {
        console.error(`Error reading file: ${filePath}`);
        return [];
    }
};

const escapeHTML = (unsafe: string) => {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
};

const generateFiles = async (
    data: any[],
    outputPath: string,
    itemsPerPage: number
) => {
    if (!fs.existsSync(outputPath)) {
        fs.mkdirSync(outputPath, { recursive: true });
    }

    const totalPages = Math.ceil(data.length / itemsPerPage);

    let htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Duplicate Lines</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <h1><center>Duplicate Lines Found<center></h1>
  <div class="container">
`;

    const fullContents = [];

    for (const [index, duplication] of data.entries()) {
        const linesA = await readLines(
            duplication.duplicationA.sourceId,
            duplication.duplicationA.start,
            duplication.duplicationA.end
        );
        const linesB = await readLines(
            duplication.duplicationB.sourceId,
            duplication.duplicationB.start,
            duplication.duplicationB.end
        );

        const formatLines = (lines) =>
            lines
                .map(
                    (line, idx) =>
                        `<span class="tr${
                            idx % 2 === 0 ? "" : " e"
                        }"><span class="th"></span><code>${escapeHTML(
                            line
                        )}</code></span>`
                )
                .join("");

        const shortContentA = formatLines(linesA.slice(0, 10));
        const fullContentA = formatLines(linesA).slice(0, 10000);
        const shortContentB = formatLines(linesB.slice(0, 10));
        const fullContentB = formatLines(linesB).slice(0, 10000);

        fullContents.push({ fullContentA, fullContentB });

        htmlContent += `
  <div class="row page" data-page="${Math.floor(index / itemsPerPage) + 1}">
    <div class="file-container">
      <div class="file">
        <h2 class="clickable-heading" title="Click to copy" data-sourceid="${
            duplication.duplicationA.sourceId
        }:${duplication.duplicationA.start}">${
            duplication.duplicationA.sourceId
        }(${duplication.duplicationA.start},${
            duplication.duplicationA.end
        })</h2>
        <pre class="code", style="counter-reset: linenum ${
            duplication.duplicationA.start
        };>${shortContentA}</pre>
      </div>
      <div class="file">
        <h2 class="clickable-heading" title="Click to copy" data-sourceid="${
            duplication.duplicationB.sourceId
        }:${duplication.duplicationB.start}">${
            duplication.duplicationB.sourceId
        }(${duplication.duplicationA.start},${
            duplication.duplicationA.end
        })</h2>
        <pre class="code", style="counter-reset: linenum ${
            duplication.duplicationB.start
        };>${shortContentB}</pre>
      </div>
    </div>
    <button class="toggle-button" onclick="showModal(${index})">Show More</button>
  </div>
`;
    }

    htmlContent += `
</div>
<div id="pagination" class="pagination">
  <button id="firstPage" onclick="showPage(1)">1</button>
  <button id="prevPage" onclick="changePage('prev')">←</button>
  <span id="pageButtons"></span>
  <button id="nextPage" onclick="changePage('next')">→</button>
  <button id="lastPage" onclick="showPage(${totalPages})">${totalPages}</button>
</div>
<div id="modal" class="modal">
  <div class="modal-content">
    <span class="close">&times;</span>
    <div class="modal-body">
      <div class="file-container"></div>
    </div>
  </div>
</div>
<script>
  const fullContents = ${JSON.stringify(fullContents)};
  let currentPage = 1;
  const totalPages = ${totalPages};

  const showModal = (index) => {
    const modal = document.getElementById('modal');
    const modalBody = document.querySelector('.modal-body .file-container');
    modalBody.innerHTML = '<div class="file"><pre class="code">' + fullContents[index].fullContentA + '</pre></div>' +
                          '<div class="file"><pre class="code">' + fullContents[index].fullContentB + '</pre></div>';
    modal.style.display = 'block';
    document.body.classList.add('no-scroll'); // Disable scrolling on body
  };

    document.querySelector('.close').addEventListener('click', () => {
      const modal = document.getElementById('modal');
      modal.style.display = 'none';
      document.body.classList.remove('no-scroll'); // Re-enable scrolling on body
    });

    window.onclick = (event) => {
      const modal = document.getElementById('modal');
      if (event.target === modal) {
        modal.style.display = 'none';
        document.body.classList.remove('no-scroll');
      }
    };

    window.addEventListener('keydown', (event) => {
      const modal = document.getElementById('modal');
      if (event.key === 'Escape') {
        modal.style.display = 'none';
        document.body.classList.remove('no-scroll');
      }
    });

    const showPage = (pageNumber) => {
      currentPage = pageNumber;
      const rows = document.querySelectorAll('.row.page');
      rows.forEach(row => {
        row.style.display = row.getAttribute('data-page') == pageNumber ? 'block' : 'none';
      });
      updatePagination();
      window.scrollTo({ top: 0, behavior: 'smooth' }); // Scroll to top
    };

    const updatePagination = () => {
      const pageButtonsContainer = document.getElementById('pageButtons');
      pageButtonsContainer.innerHTML = '';

      const startPage = Math.max(1, currentPage - 1);
      const endPage = Math.min(totalPages, currentPage + 1);

      for (let i = startPage; i <= endPage; i++) {
        const pageButton = document.createElement('button');
        pageButton.classList.add('page-btn');
        pageButton.setAttribute('data-page', i);
        pageButton.onclick = () => showPage(i);
        pageButton.innerText = i;
        if (i === currentPage) {
          pageButton.classList.add('active');
        }
        pageButtonsContainer.appendChild(pageButton);
      }

      document.getElementById('firstPage').style.display = currentPage > 2 ? 'inline-block' : 'none';
      document.getElementById('prevPage').style.display = currentPage > 1 ? 'inline-block' : 'none';
      document.getElementById('nextPage').style.display = currentPage < totalPages ? 'inline-block' : 'none';
      document.getElementById('lastPage').style.display = currentPage < totalPages - 1 ? 'inline-block' : 'none';
    };

    const changePage = (direction) => {
      if (direction === 'prev' && currentPage > 1) {
        showPage(currentPage - 1);
      } else if (direction === 'next' && currentPage < totalPages) {
        showPage(currentPage + 1);
      }
    };

    document.addEventListener('DOMContentLoaded', () => {
      showPage(1); // Show the first page by default

      // Attach copy to clipboard event
      document.querySelectorAll('.clickable-heading').forEach(heading => {
        heading.addEventListener('click', () => {
          copyToClipboard(heading.dataset.sourceid);
        });
      });
    });

    const copyToClipboard = (text) => {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      alert('Copied to clipboard: ' + text);
    };
  </script>
</body>
</html>
`;

    const cssContent = `
body, html {
    font-family: Arial, sans-serif;
    margin: 0;
    padding: 0;
    background-color: #f4f4f4;
}

.container {
    padding: 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
}

.row {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    margin-bottom: 20px;
}

.file-container {
    display: flex;
    justify-content: center;
    width: 100%;
}

.file {
    width: 48%; /* Increased width */
    display: inline-block;
    vertical-align: top;
    padding: 10px;
    box-sizing: border-box;
    text-align: left;
    margin: 1%; /* Added margin for separation */
}

.pagination {
    display: flex;
    justify-content: center;
    margin-top: 20px;
    padding-bottom: 20px; /* Space below pagination buttons */
}

.pagination button {
    background-color: #007bff;
    color: white;
    border: none;
    padding: 10px;
    margin: 0 5px;
    cursor: pointer;
    border-radius: 4px;
}

.pagination button:hover {
    background-color: #0056b3;
}

.pagination button.active {
    background-color: #0056b3;
    font-weight: bold;
}

.file h2 {
    text-align: left;
    margin: 0 0 10px 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    direction: rtl;
    width: 100%;
}

.file h2:hover {
    cursor: pointer;
    color: blue;
    text-decoration: underline;
}

.file pre {
    background-color: #f8f8f8;
    border: 1px solid #ddd;
    border-radius: 4px;
    padding: 10px;
    white-space: pre-wrap;
    overflow: auto;
    text-align: left;
}

.toggle-button {
    width: 200px;
    margin-top: 10px;
    padding: 10px;
    background-color: #007bff;
    color: white;
    border: none;
    cursor: pointer;
    border-radius: 4px;
    text-align: center;
    display: block;
    margin-left: auto;
    margin-right: auto;
}

.close {
    position: absolute;
    top: 10px;
    right: 10px;
    font-size: 1.5em;
    cursor: pointer;
    color: #aaa;
}

.close:hover {
    color: black;
}

.modal {
    display: none;
    position: fixed;
    z-index: 1000;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    overflow: auto;
    background-color: rgba(0,0,0,0.4);
}

.modal-content {
    background-color: #fefefe;
    margin: auto;
    padding: 20px;
    border: 1px solid #888;
    width: 80%;
    overflow-y: auto;
    max-height: 80%;
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    top: 10vh;
    bottom: 10vh;
}

.modal-body .file-container {
    display: flex;
    justify-content: center;
    width: 100%;
}

.no-scroll {
    overflow: hidden;
}

/* Styling for line numbering in pre.code */
pre.code {
    display: table;
    table-layout: fixed;
    width: 100%; /* anything but auto, otherwise fixed layout not guaranteed */
    white-space: pre-wrap;
}
pre.code::before {
    counter-reset: linenum;
}
pre.code span.tr {
    display: table-row;
    counter-increment: linenum;
}
pre.code span.th { /* used for line numbers */
    display: table-cell;
    user-select: none;
    -moz-user-select: none;
    -webkit-user-select: none;
    width: 4em; /* or whatever the desired width of the numbers column is */
}
pre.code span.th::before {
    content: counter(linenum) ".";
    text-align: right;
    display: block;
}
pre.code span.th {
    background: #f0f0f0;
    padding: 3px;
    border-right: solid 1px silver;
    border-top: solid 1px silver;
}
pre.code code {
    display: table-cell;
    padding: 3px;
}

/* Additional styling for alternate rows */
pre.code span.tr.e code {
    background: rgb(147, 202, 250); /* Light blue background for alternate lines */
}
pre.code span.tr.e span.th {
    background: #e0e0e0; /* Slightly different background for line numbers in alternate lines */
}

pre.code span.tr.first-row span.th {
    border-top: none;
}
`;

    await fs.promises.writeFile(
        path.join(outputPath, "index.html"),
        htmlContent
    );
    await fs.promises.writeFile(
        path.join(outputPath, "styles.css"),
        cssContent
    );
    logger.essential("HTML and CSS files generated successfully!");
};

export const createHTML = async (
    inputPath: string,
    outputPath: string,
    itemsPerPage = 10
) => {
    const data = await readJSON(inputPath);
    await generateFiles(data, outputPath, itemsPerPage);
};

// Example usage:
// createHTML("C:\\Users\\dixit\\Desktop\\stores\\cloneStore\\2024-07-15T16-45-04.763Z\\clonesReport\\mergedClones.json", "C:\\Users\\dixit\\Desktop\\stores\\cloneStore\\try\\small")
// createHTML(
//     "C:\\Users\\dixit\\Desktop\\stores\\cloneStore\\2024-07-15T15-49-18.765Z\\clonesReport\\mergedClones.json",
//     "C:\\Users\\dixit\\Desktop\\stores\\cloneStore\\try"
// );
