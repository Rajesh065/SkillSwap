(function () {
    "use strict";

    const tools = [];

    function read(key, fallback) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value == null ? fallback : value;
        } catch (_) {
            return fallback;
        }
    }

    function currentUser() {
        return localStorage.getItem("session") || "";
    }

    function members() {
        return MEMBERS.map(m => ({
            id: String(m[0]),
            name: String(m[1] || ""),
            teaches: String(m[2] || ""),
            wants: String(m[3] || ""),
            city: String(m[4] || "")
        }));
    }

    function skills(value) {
        return String(value || "").split(/[,;|]/)
            .map(x => x.trim()).filter(Boolean);
    }

    function countBy(rows, key) {
        const result = {};
        rows.forEach(row => {
            const value = String(row[key] || "").trim();
            if (value) result[value] = (result[value] || 0) + 1;
        });
        return Object.keys(result).map(name => ({
            name: name,
            count: result[name]
        })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    }

    function allRequests() {
        const accounts = [
            "user@demo.com", "faculty@demo.com",
            "admin@demo.com", "owner@demo.com"
        ];
        const approved = read("approved", []);
        const rows = [];

        accounts.forEach(email => {
            read("requests:" + email, []).forEach(request => {
                rows.push({
                    account: email,
                    request: String(request),
                    status: approved.includes(email + "|" + request)
                        ? "Approved" : "Waiting for faculty review"
                });
            });
        });
        return rows;
    }

    function rowsFor(mode) {
        const people = members();
        const user = currentUser();
        const requests = allRequests();
        const posts = read("posts", []);
        const suspended = read("suspended", []);
        const approved = read("approved", []);

        const baseSkills = people.flatMap(m => [
            ...skills(m.teaches).map(skill => ({
                member: m.name, city: m.city, skill: skill, type: "Teaching"
            })),
            ...skills(m.wants).map(skill => ({
                member: m.name, city: m.city, skill: skill, type: "Learning"
            }))
        ]);

        switch (mode) {
            case "members":
                return people;

            case "teaching":
                return baseSkills.filter(x => x.type === "Teaching");

            case "learning":
                return baseSkills.filter(x => x.type === "Learning");

            case "cities":
                return countBy(people.map(m => ({ city: m.city })), "city")
                    .map(x => ({ city: x.name, members: x.count }));

            case "matches": {
                const result = [];
                for (let i = 0; i < people.length; i++) {
                    for (let j = i + 1; j < people.length; j++) {
                        const a = people[i], b = people[j];
                        const aTeach = skills(a.teaches).map(x => x.toLowerCase());
                        const aWant = skills(a.wants).map(x => x.toLowerCase());
                        const bTeach = skills(b.teaches).map(x => x.toLowerCase());
                        const bWant = skills(b.wants).map(x => x.toLowerCase());
                        const first = aTeach.filter(x => bWant.includes(x));
                        const second = bTeach.filter(x => aWant.includes(x));
                        if (first.length && second.length) {
                            result.push({
                                memberA: a.name, memberB: b.name,
                                aCanTeach: first.join(", "),
                                bCanTeach: second.join(", "),
                                mutualSkills: first.length + second.length
                            });
                        }
                    }
                }
                return result.sort((a, b) => b.mutualSkills - a.mutualSkills);
            }

            case "supply":
                return countBy(baseSkills.filter(x => x.type === "Teaching"), "skill")
                    .map(x => ({ skill: x.name, teachers: x.count }));

            case "demand":
                return countBy(baseSkills.filter(x => x.type === "Learning"), "skill")
                    .map(x => ({ skill: x.name, learners: x.count }));

            case "popular":
                return countBy(baseSkills, "skill")
                    .map(x => ({ skill: x.name, mentions: x.count }));

            case "gaps": {
                const supply = new Set(baseSkills
                    .filter(x => x.type === "Teaching")
                    .map(x => x.skill.toLowerCase()));
                return countBy(baseSkills.filter(x =>
                    x.type === "Learning" && !supply.has(x.skill.toLowerCase())
                ), "skill").map(x => ({
                    skill: x.name, interestedLearners: x.count
                }));
            }

            case "cityskills":
                return countBy(baseSkills, "city").map(x => {
                    const cityRows = baseSkills.filter(y => y.city === x.name);
                    return {
                        city: x.name,
                        teachingEntries: cityRows.filter(y => y.type === "Teaching").length,
                        learningEntries: cityRows.filter(y => y.type === "Learning").length
                    };
                });

            case "following": {
                const ids = read("follows:" + user, []);
                return people.filter(m => ids.includes(Number(m.id)) ||
                    ids.includes(m.id));
            }

            case "likes":
                return read("likes:" + user, []).map(value => ({
                    savedReference: String(value),
                    note: "Local like reference"
                }));

            case "requests":
                return read("requests:" + user, []).map(request => ({
                    request: String(request),
                    status: read("approved", []).includes(user + "|" + request)
                        ? "Approved" : "Waiting for faculty review"
                }));

            case "requeststats":
            case "requesthistory":
                return requests;

            case "approvals":
                return requests.filter(x => x.status === "Waiting for faculty review");

            case "posts":
                return posts.map((post, index) => ({
                    number: index + 1,
                    content: String(post)
                }));

            case "engagement":
                return [{
                    metric: "Community posts", value: posts.length
                }, {
                    metric: "Current account likes",
                    value: read("likes:" + user, []).length
                }, {
                    metric: "Current account follows",
                    value: read("follows:" + user, []).length
                }, {
                    metric: "Current account requests",
                    value: read("requests:" + user, []).length
                }];

            case "moderation":
            case "suspended":
                return people.filter(m => suspended.includes(m.id) ||
                    suspended.includes(Number(m.id))).map(m => ({
                        id: m.id, name: m.name, city: m.city,
                        status: "Suspended"
                    }));

            case "overview":
            case "health":
                return [{
                    metric: "Member records", value: people.length
                }, {
                    metric: "Unique teaching skills",
                    value: new Set(baseSkills.filter(x => x.type === "Teaching")
                        .map(x => x.skill.toLowerCase())).size
                }, {
                    metric: "Unique learning skills",
                    value: new Set(baseSkills.filter(x => x.type === "Learning")
                        .map(x => x.skill.toLowerCase())).size
                }, {
                    metric: "Cities represented",
                    value: new Set(people.map(x => x.city).filter(Boolean)).size
                }, {
                    metric: "Saved community posts", value: posts.length
                }, {
                    metric: "Stored swap requests", value: requests.length
                }];

            case "quality":
                return people.map(m => ({
                    id: m.id,
                    name: m.name,
                    missingTeachingSkill: !m.teaches.trim(),
                    missingLearningGoal: !m.wants.trim(),
                    missingCity: !m.city.trim(),
                    status: m.name && m.teaches && m.wants && m.city
                        ? "Basic fields present" : "Review profile"
                }));

            case "duplicates": {
                const seen = new Set();
                return people.filter(m => {
                    const key = (m.name + "|" + m.city).toLowerCase().trim();
                    if (seen.has(key)) return true;
                    seen.add(key);
                    return false;
                });
            }

            case "mentors":
                return people.map(m => ({
                    name: m.name, city: m.city,
                    skillsOffered: skills(m.teaches).length,
                    teachingSkills: m.teaches
                })).sort((a, b) => b.skillsOffered - a.skillsOffered);

            case "learners":
                return people.map(m => ({
                    name: m.name, city: m.city,
                    learningGoals: skills(m.wants).length,
                    wantedSkills: m.wants
                })).sort((a, b) => b.learningGoals - a.learningGoals);

            case "cityrank":
                return countBy(people.map(m => ({ city: m.city })), "city")
                    .map((x, index) => ({
                        rank: index + 1, city: x.name, members: x.count
                    }));

            case "memberexport":
                return people;

            case "skillexport":
                return baseSkills;

            case "overlap": {
                const result = [];
                const supply = new Set(baseSkills
                    .filter(x => x.type === "Teaching")
                    .map(x => x.skill.toLowerCase()));
                baseSkills.filter(x => x.type === "Learning").forEach(x => {
                    if (supply.has(x.skill.toLowerCase())) {
                        result.push({
                            skill: x.skill, interestedMember: x.member,
                            city: x.city, supplyAvailable: "Yes"
                        });
                    }
                });
                return result;
            }

            case "discovery":
                return countBy(people.map(m => ({ city: m.city })), "city")
                    .map(x => ({
                        discoveryArea: x.name,
                        memberProfiles: x.count,
                        opportunity: x.count === 1
                            ? "Limited local network" : "Explore peer connections"
                    }));

            default:
                return [];
        }
    }

    function register(tool) {
        if (tool && tool.id && tool.title) tools.push(tool);
    }

    function downloadCSV(rows, filename) {
        if (!rows.length) return;
        const columns = Object.keys(rows[0]);
        const quote = value => '"' +
            String(value == null ? "" : value).replace(/"/g, '""') + '"';
        const content = [
            columns.map(quote).join(","),
            ...rows.map(row => columns.map(k => quote(row[k])).join(","))
        ].join("\r\n");

        const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    function node(tag, text, parent) {
        const element = document.createElement(tag);
        element.textContent = text == null ? "" : String(text);
        parent.appendChild(element);
        return element;
    }

    function renderHome() {
        const root = document.getElementById("skillswap-tools");
        root.innerHTML = "";
        node("h1", "SkillSwap Feature Hub", root);
        node("p", "Explore member discovery, skill exchange insights and community activity.", root);

        const grid = node("section", "", root);
        grid.className = "tiles";

        tools.forEach(tool => {
            const card = node("article", "", grid);
            node("h3", tool.title, card);
            node("p", tool.description, card);
            const button = node("button", "Open feature", card);
            button.type = "button";
            button.addEventListener("click", () => renderTool(tool));
        });
    }

    function renderTool(tool) {
        const root = document.getElementById("skillswap-tools");
        root.innerHTML = "";
        node("h1", tool.title, root);
        node("p", tool.description, root);

        const back = node("button", "Back to feature hub", root);
        back.type = "button";
        back.onclick = renderHome;

        const rows = rowsFor(tool.mode);
        node("p", rows.length + " record(s) available from local SkillSwap data.", root);

        if (!rows.length) {
            node("p", "No records are currently available for this feature.", root);
            return;
        }

        const search = node("input", "", root);
        search.type = "search";
        search.placeholder = "Filter these results";
        search.setAttribute("aria-label", "Filter feature results");

        const exportButton = node("button", "Export CSV", root);
        exportButton.type = "button";
        exportButton.onclick = () => downloadCSV(rows, tool.id + ".csv");

        const tableWrap = node("div", "", root);
        tableWrap.className = "table";

        function draw() {
            tableWrap.innerHTML = "";
            const query = search.value.trim().toLowerCase();
            const filtered = rows.filter(row =>
                Object.values(row).join(" ").toLowerCase().includes(query)
            );
            if (!filtered.length) {
                node("p", "No matching records.", tableWrap);
                return;
            }

            const table = node("table", "", tableWrap);
            const head = node("thead", "", table);
            const headerRow = node("tr", "", head);
            const keys = Object.keys(filtered[0]);
            keys.forEach(key => node("th", key, headerRow));

            const body = node("tbody", "", table);
            filtered.forEach(row => {
                const tr = node("tr", "", body);
                keys.forEach(key => node("td", row[key], tr));
            });
        }

        search.addEventListener("input", draw);
        draw();
    }

    window.SkillSwapTools = { register: register };

    document.addEventListener("DOMContentLoaded", renderHome);
})();
