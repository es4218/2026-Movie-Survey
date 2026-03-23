const MONTH_ORDER = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

const state = {
  selected: new Set(),
  expandAll: false
};

function getConfig() {
  return window.APP_CONFIG || {};
}

function movieId(month, title) {
  return `${month}__${title}`.toLowerCase().replace(/[^a-z0-9_]+/g, "-");
}

function updateSelectedCount() {
  const selectedCount = document.getElementById("selectedCount");
  selectedCount.textContent = `Selected: ${state.selected.size}`;
}

function guessGenres(title = "") {
  const t = title.toLowerCase();
  const found = new Set();
  const rules = [
    [/avatar|star wars|dune|galaxy|planet|space|future|alien|tron/, "Sci-Fi"],
    [/toy story|animation|animated|dragon|shrek|pixar/, "Animation"],
    [/love|romance|valentine|heart|wedding|honeymoon/, "Romance"],
    [/horror|silent hill|dracula|strangers|bone temple|28 years later|whistle/, "Horror"],
    [/mission|war|battle|killer|crime|chase/, "Thriller"],
    [/marvel|superman|batman|spider|avengers|hero/, "Action"],
    [/christmas|family|kids|dog|wonderdog/, "Family"],
    [/comedy|funny|brooks|mockumentary/, "Comedy"],
    [/documentary|doc/, "Documentary"]
  ];

  for (const [regex, label] of rules) {
    if (regex.test(t)) found.add(label);
    if (found.size >= 2) break;
  }

  if (!found.size) found.add("Drama");
  return [...found];
}

function getGenres(movie) {
  if (movie.genres?.length) return movie.genres;
  return guessGenres(movie.title);
}

function getMainstreamScore(movie = {}) {
  const explicit = Number(movie.mainstreamScore || 0);
  if (explicit > 0) return explicit;
  const title = (movie.title || "").toLowerCase();
  const franchiseBoost =
    /avatar|hunger games|toy story|wicked|marvel|dc|star wars|mission impossible|shrek|zootopia|minions|superman|batman/.test(
      title
    )
      ? 40
      : 0;
  return franchiseBoost + (movie.isImax ? 5 : 0);
}

function parseDateKey(dateText = "") {
  const match = dateText.match(/(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})/i);
  if (!match) return 999;
  return Number(match[2]);
}

function sortMoviesForMonth(movies = []) {
  return [...movies].sort((a, b) => {
    const scoreDiff = getMainstreamScore(b) - getMainstreamScore(a);
    if (scoreDiff !== 0) return scoreDiff;
    const dayDiff = parseDateKey(a.date) - parseDateKey(b.date);
    if (dayDiff !== 0) return dayDiff;
    return a.title.localeCompare(b.title);
  });
}

function createTag(text, type = "genre") {
  const tag = document.createElement("span");
  tag.className = `tag ${type === "imax" ? "tag-imax" : "tag-genre"}`;
  tag.textContent = text;
  return tag;
}

function createMovieDetails(month, movie) {
  const id = movieId(month, movie.title);
  const card = document.createElement("article");
  card.className = "movie-item";

  const header = document.createElement("div");
  header.className = "movie-header";
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.id = id;
  checkbox.name = "movie";
  checkbox.value = `${movie.title} (${month})`;
  checkbox.checked = state.selected.has(checkbox.value);
  if (checkbox.checked) card.classList.add("is-selected");
  checkbox.addEventListener("click", (event) => event.stopPropagation());
  checkbox.addEventListener("change", () => {
    if (checkbox.checked) {
      state.selected.add(checkbox.value);
      card.classList.add("is-selected");
    } else {
      state.selected.delete(checkbox.value);
      card.classList.remove("is-selected");
    }
    updateSelectedCount();
  });

  const textWrap = document.createElement("div");
  textWrap.className = "movie-main";
  const title = document.createElement("div");
  title.className = "movie-title";
  title.textContent = movie.title;

  const metaRow = document.createElement("div");
  metaRow.className = "movie-meta";

  const date = document.createElement("span");
  date.className = "movie-date";
  date.textContent = (movie.date || month).replace(/\s*\([^)]+\)\s*$/, "");

  const tags = document.createElement("div");
  tags.className = "movie-tags";
  getGenres(movie).forEach((genre) => tags.append(createTag(genre, "genre")));
  if (movie.isImax) tags.append(createTag("IMAX", "imax"));
  if (movie.isReRelease) tags.append(createTag("Re-Release", "genre"));

  metaRow.append(date, tags);
  textWrap.append(title, metaRow);
  header.append(checkbox, textWrap);

  const content = document.createElement("div");
  content.className = "movie-content";

  const poster = document.createElement("img");
  poster.alt = `${movie.title} poster`;
  poster.loading = "lazy";
  poster.src = movie.poster || "";
  if (!movie.poster) poster.style.visibility = "hidden";

  const info = document.createElement("div");
  info.className = "movie-details";

  const synopsis = document.createElement("p");
  synopsis.textContent = movie.synopsis || "Synopsis coming soon.";

  const actors = document.createElement("p");
  actors.textContent = movie.actors?.length ? `Actors: ${movie.actors.join(", ")}` : "Actors: TBD";

  const link = document.createElement("a");
  link.href = movie.trailerUrl || movie.infoUrl || "#";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Open movie trailer";
  if (!movie.trailerUrl && !movie.infoUrl) link.style.display = "none";

  info.append(synopsis, actors, link);
  content.append(poster, info);
  card.append(header, content);
  return card;
}

function renderMovies(payload) {
  const container = document.getElementById("movieContainer");
  container.innerHTML = "";

  for (const month of MONTH_ORDER) {
    const monthMovies = payload.months?.[month] || [];
    const movies = sortMoviesForMonth(monthMovies);
    if (!movies.length) continue;

    const monthCard = document.createElement("details");
    monthCard.className = "month-card month-group";
    monthCard.open = false;

    const monthHeader = document.createElement("summary");
    monthHeader.className = "month-header";
    const monthName = document.createElement("strong");
    monthName.className = "month-name";
    monthName.textContent = month;
    const monthCount = document.createElement("span");
    monthCount.className = "month-count";
    monthCount.textContent = `${movies.length} films`;
    const monthChevron = document.createElement("span");
    monthChevron.className = "month-chevron";
    monthChevron.textContent = "⌄";
    monthHeader.append(monthName, monthCount, monthChevron);
    monthCard.append(monthHeader);

    const monthBody = document.createElement("div");
    monthBody.className = "month-body";
    movies.forEach((movie) => {
      monthBody.append(createMovieDetails(month, movie));
    });
    monthCard.append(monthBody);

    container.append(monthCard);
  }
}

function setupExpandButton() {
  const btn = document.getElementById("expandAllBtn");
  btn.addEventListener("click", () => {
    state.expandAll = !state.expandAll;
    document.querySelectorAll("details.month-group").forEach((details) => {
      details.open = state.expandAll;
    });
    btn.textContent = state.expandAll ? "Collapse all" : "Expand all";
  });
}

function selectedMoviesAsText() {
  return [...state.selected].sort().map((item) => `- ${item}`).join("\n");
}

function openMailtoFallback(fromName, message, selectedText) {
  const config = getConfig();
  const to = config.TO_EMAIL || "";
  const subject = encodeURIComponent("2026 Movies You Want to Watch");
  const body = encodeURIComponent(
    `From: ${fromName || "Movie Survey"}\n\nNote: ${message || "No note"}\n\nSelected Movies:\n${selectedText}`
  );
  window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
}

async function submitSelections(event) {
  event.preventDefault();
  const status = document.getElementById("status");
  const submitBtn = document.getElementById("submitBtn");
  const config = getConfig();
  const fromName = document.getElementById("fromName")?.value?.trim() || "";
  const message = document.getElementById("message")?.value?.trim() || "";
  const selectedText = selectedMoviesAsText();

  if (!state.selected.size) {
    status.textContent = "Pick at least one movie first.";
    return;
  }

  if (!config.EMAILJS_PUBLIC_KEY || !config.EMAILJS_SERVICE_ID || !config.EMAILJS_TEMPLATE_ID) {
    status.textContent = "EmailJS is not configured yet (check config.js).";
    return;
  }

  submitBtn.disabled = true;
  status.textContent = "Sending...";

  try {
    window.emailjs.init({ publicKey: config.EMAILJS_PUBLIC_KEY });
    await window.emailjs.send(config.EMAILJS_SERVICE_ID, config.EMAILJS_TEMPLATE_ID, {
      from_name: fromName || "Movie Survey",
      to_email: config.TO_EMAIL || "",
      message: message || "No note",
      selected_movies: selectedText,
      selected_count: state.selected.size
    });
    status.textContent = "Sent successfully.";
    event.target.reset();
    state.selected.clear();
    updateSelectedCount();
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    console.error(error);
    status.textContent = "EmailJS failed. Opening Mail app as backup...";
    openMailtoFallback(fromName, message, selectedText);
  } finally {
    submitBtn.disabled = false;
  }
}

async function boot() {
  const status = document.getElementById("status");
  try {
    const payload = window.MOVIE_DATA
      ? window.MOVIE_DATA
      : await fetch("./data/movies-2026.json").then((response) => {
          if (!response.ok) throw new Error(`Could not load movie list: ${response.status}`);
          return response.json();
        });
    renderMovies(payload);
    updateSelectedCount();
    setupExpandButton();
    document.getElementById("movieForm").addEventListener("submit", submitSelections);
  } catch (error) {
    console.error(error);
    status.textContent = "Could not load movies. Run npm run fetch:movies first.";
  }
}

boot();
