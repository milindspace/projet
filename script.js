const searchBar = document.getElementById('searchBar');
const sectionInput = document.getElementById('sectionInput');
const sectionsContainer = document.getElementById('sectionsContainer');
let sectionList = [];
let currentActiveSection = '';

fetch('/api/sections')
    .then(res => res.json())
    .then(data => {
        sectionList = data.map(name => name.trim().toLowerCase());
        renderSections(data);

        const savedSection = localStorage.getItem('activeSection');
        const sectionToShow = (savedSection && sectionList.includes(savedSection))
            ? savedSection
            : sectionList[0];

        showSection(sectionToShow);
        loadSectionData(sectionToShow);
    });

function renderSections(list) {
    sectionsContainer.innerHTML = "";
    list.forEach((name) => {
        const section = document.createElement('div');
        section.classList.add('section');
        section.dataset.sectionName = name.trim().toLowerCase();

        section.innerHTML = `
            <h1>${name}</h1>
            <div class="slide left-slide">
                <h2 class="program-toggle">${name} Programs</h2>
                <div class="program-list">Loaded from ${name}_program.json</div>
            </div>
            <div class="slide right-slide">
                <h2 class="concept-toggle">${name} Concepts</h2>
                <div class="concept-list">Loaded from ${name}_concept.json</div>
            </div>
            <div class="program-entry-container hidden input-container">
                <input type="text" placeholder="Program Name" class="program-name-input" />
                <textarea placeholder="Paste your code here" class="program-code-input"></textarea>
            </div>
            <div class="concept-entry-container hidden input-container">
                <input type="text" placeholder="Concept Name" class="concept-name-input" />
                <textarea placeholder="Enter bullets here" class="concept-bullets-input"></textarea>
            </div>
        `;

        sectionsContainer.appendChild(section);

        const programToggle = section.querySelector('.program-toggle');
        programToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            currentActiveSection = name.trim().toLowerCase();
            toggleProgramEntry(section);
        });

        const conceptToggle = section.querySelector('.concept-toggle');
        conceptToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            currentActiveSection = name.trim().toLowerCase();
            toggleConceptEntry(section);
        });
    });
}

function showSection(name) {
    document.querySelectorAll('.section').forEach(section => {
        section.style.display = section.dataset.sectionName === name ? 'flex' : 'none';
    });
    loadSectionData(name);
    localStorage.setItem('activeSection', name);
}

document.addEventListener('keydown', (e) => {
    const isEditingCode = !codeViewModal.classList.contains('hidden') && codeContent.isContentEditable;
    const isInputFocused = ['INPUT', 'TEXTAREA'].includes(e.target.tagName);

    if (isInputFocused || isEditingCode) return; // Don't interfere with typing

    if (e.key === 's') {
        e.preventDefault();
        searchBar.classList.remove('hidden'); // Remove hidden class
        searchBar.style.display = 'block'; // Ensure display is set to block
        sectionInput.value = '';
        sectionInput.focus();
    }
    if (e.key === 'p') {
        toggleSlide('left-slide');
    }
    if (e.key === 'c') {
        toggleSlide('right-slide');
    }
});

sectionInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const inputName = sectionInput.value.trim().toLowerCase();
        if (inputName && sectionList.includes(inputName)) {
            showSection(inputName);
            searchBar.classList.add('hidden');
            searchBar.style.display = 'none';
            sectionInput.value = '';
        }
    }
});

function toggleSlide(slideClass) {
    const activeSection = document.querySelector('.section[style*="display: flex"]');
    if (!activeSection) return;
    const targetSlide = activeSection.querySelector(`.${slideClass}`);
    targetSlide.style.display = targetSlide.style.display === 'block' ? 'none' : 'block';
}

function toggleProgramEntry(section) {
    document.querySelectorAll('.program-entry-container').forEach(container => container.classList.add('hidden'));
    document.querySelectorAll('.concept-entry-container').forEach(container => container.classList.add('hidden'));
    document.querySelectorAll('.slide.left-slide').forEach(slide => slide.style.display = 'none');

    const programEntry = section.querySelector('.program-entry-container');
    programEntry.classList.remove('hidden');
    const programNameInput = programEntry.querySelector('.program-name-input');
    setTimeout(() => programNameInput.focus(), 0);
}

function toggleConceptEntry(section) {
    document.querySelectorAll('.program-entry-container').forEach(container => container.classList.add('hidden'));
    document.querySelectorAll('.concept-entry-container').forEach(container => container.classList.add('hidden'));
    document.querySelectorAll('.slide.right-slide').forEach(slide => slide.style.display = 'none');

    const conceptEntry = section.querySelector('.concept-entry-container');
    conceptEntry.classList.remove('hidden');

    // Clear inputs only if not in edit mode
    if (!editingConcept.originalName) {
        const conceptNameInput = conceptEntry.querySelector('.concept-name-input');
        const conceptBulletsInput = conceptEntry.querySelector('.concept-bullets-input');
        conceptNameInput.value = '';
        conceptBulletsInput.value = '';
    }

    setTimeout(() => conceptEntry.querySelector('.concept-name-input').focus(), 0);
}

function getFileExtension(sectionName) {
    switch (sectionName) {
        case 'java': return '.java';
        case 'c': return '.c';
        case 'sql': return '.sql';
        default: return '';
    }
}

function createFileOnServer(sectionName, name, content, type = 'program') {
    fetch('/api/create-program', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sectionName, programName: name, programCode: content, type })
    })
    .then(res => res.json())
    .catch(err => console.error('Error creating file:', err));
}

function createConceptOnServer(sectionName, conceptName, conceptBullets) {
    fetch('/api/create-concept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sectionName, conceptName, conceptBullets })
    })
    .then(res => res.json())
    .then(data => {
        if (data.error) {
            console.warn(data.error);
        }
    })
    .catch(err => console.error('Error creating concept:', err));
}

function loadSectionData(sectionName) {
    const sectionDiv = [...document.querySelectorAll('.section')].find(s => s.dataset.sectionName === sectionName);
    if (!sectionDiv) return;

    fetch(`/data/${sectionName}_program.json`)
        .then(res => res.json())
        .then(programList => {
            const programListDiv = sectionDiv.querySelector('.program-list');
            if (programList.length === 0) {
                programListDiv.textContent = '(No programs found)';
                return;
            }
            programListDiv.innerHTML = '<ul>' + programList.map(p => `<li>${p}</li>`).join('') + '</ul>';
        })
        .catch(() => {
            sectionDiv.querySelector('.program-list').textContent = '(Error loading program list)';
        });

    fetch(`/data/${sectionName}_concept.json`)
        .then(res => res.json())
        .then(conceptList => {
            const conceptListDiv = sectionDiv.querySelector('.concept-list');
            if (conceptList.length === 0) {
                conceptListDiv.textContent = '(No concepts found)';
                return;
            }
            conceptListDiv.innerHTML = conceptList.map(concept => {
                const bullets = Array.isArray(concept.bullets) ? concept.bullets : [concept.bullets];
                const bulletsHtml = bullets.length ? bullets.map(b => `<li>${b}</li>`).join('') : '<li>(No bullets)</li>';
                return `<div class="concept-item"><strong>${concept.name}</strong><ul>${bulletsHtml}</ul></div>`;
            }).join('');
        })
        .catch(() => {
            sectionDiv.querySelector('.concept-list').textContent = '(Error loading concept list)';
        });
}

const codeViewModal = document.getElementById('codeViewModal');
const codeContent = document.getElementById('codeContent');

let currentEditing = {
    sectionName: '',
    programName: ''
};

document.addEventListener('click', (e) => {
    // View code on <li> click
    if (e.target.tagName === 'LI' && e.target.closest('.program-list')) {
        const li = e.target;
        const programName = li.textContent.trim();
        const section = li.closest('.section');
        if (!section) return;

        const sectionName = section.dataset.sectionName;
        const extension = getFileExtension(sectionName);
        const filePath = `/data/${sectionName}_program/${programName}${extension}`;

        fetch(filePath)
            .then(res => {
                if (!res.ok) throw new Error('File not found');
                return res.text();
            })
            .then(code => {
                codeContent.textContent = code;
                codeContent.contentEditable = "false";
                codeViewModal.classList.remove('hidden');

                // Save current state
                currentEditing.sectionName = sectionName;
                currentEditing.programName = programName;
            })
            .catch(() => {
                codeContent.textContent = '⚠️ Unable to load the code file.';
                codeViewModal.classList.remove('hidden');
            });
    }

    // Close modal and submit update if clicked outside the code-box
    if (
        !e.target.closest('.code-box') &&
        !codeViewModal.classList.contains('hidden')
    ) {
        if (codeContent.isContentEditable) {
            // Submit edited code
            const updatedCode = codeContent.textContent.trim();
            const { sectionName, programName } = currentEditing;

            createFileOnServer(sectionName, programName, updatedCode);
        }

        codeViewModal.classList.add('hidden');
        codeContent.contentEditable = "false";
    }
});

codeContent.addEventListener('dblclick', () => {
    codeContent.contentEditable = "true";
    codeContent.focus();
});

// === Concept Edit and Create Support ===
let editingConcept = { section: '', originalName: '' };

// Handle single click on concept name to enable editing
document.addEventListener('click', (e) => {
    const conceptNameElement = e.target.closest('.concept-item strong');
    if (!conceptNameElement) return;

    const conceptItem = conceptNameElement.closest('.concept-item');
    const section = conceptItem.closest('.section');
    const sectionName = section?.dataset.sectionName;
    if (!sectionName) return;

    // Prevent other click handlers from closing the container
    e.stopPropagation();

    const conceptName = conceptNameElement.textContent.trim();
    const bullets = [...conceptItem.querySelectorAll('li')].map(li => li.textContent.trim());

    // Set editing state
    editingConcept = {
        section: sectionName,
        originalName: conceptName
    };

    // Show the concept entry container
    toggleConceptEntry(section);

    // Populate input fields
    const container = section.querySelector('.concept-entry-container');
    const conceptNameInput = container.querySelector('.concept-name-input');
    const conceptBulletsInput = container.querySelector('.concept-bullets-input');

    conceptNameInput.value = conceptName;
    conceptBulletsInput.value = bullets.join('\n');

    // Focus the name input
    setTimeout(() => conceptNameInput.focus(), 0);
});

// Handle outside clicks for concept entry container
document.addEventListener('click', (e) => {
    document.querySelectorAll('.program-entry-container').forEach(container => {
        if (!container.classList.contains('hidden')) {
            const section = container.closest('.section');
            const name = section.dataset.sectionName;
            const programName = container.querySelector('.program-name-input').value.trim();
            const programCode = container.querySelector('.program-code-input').value.trim();
            if (programName && programCode) {
                createFileOnServer(name, programName, programCode);

                // Real-time DOM update for program list
                const listDiv = section.querySelector('.program-list');
                const ul = listDiv.querySelector('ul') || document.createElement('ul');
                const li = document.createElement('li');
                li.textContent = programName;
                ul.appendChild(li);
                listDiv.innerHTML = '';
                listDiv.appendChild(ul);
            }
            container.classList.add('hidden');
        }
    });

    document.querySelectorAll('.concept-entry-container').forEach(container => {
        if (container.classList.contains('hidden')) return;

        // Skip if clicked inside container, on concept toggle, or on concept name
        const isInsideContainer = container.contains(e.target);
        const isConceptToggle = e.target.classList.contains('concept-toggle');
        const isConceptName = e.target.closest('.concept-item strong');
        if (isInsideContainer || isConceptToggle || isConceptName) return;

        const section = container.closest('.section');
        const sectionName = section.dataset.sectionName;
        const conceptName = container.querySelector('.concept-name-input').value.trim();
        const conceptBulletsRaw = container.querySelector('.concept-bullets-input').value.trim();

        // Require concept name to proceed
        if (!conceptName) {
            container.classList.add('hidden');
            editingConcept = { section: '', originalName: '' };
            return;
        }

        // Normalize bullets
        const bullets = conceptBulletsRaw 
            ? conceptBulletsRaw.split('\n').map(b => b.trim()).filter(Boolean) 
            : [];

        // Edit mode
        if (editingConcept.section === sectionName && editingConcept.originalName) {
            fetch('/api/update-concept', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sectionName,
                    originalName: editingConcept.originalName,
                    conceptName,
                    conceptBullets: bullets
                })
            })
            .then(res => {
                if (!res.ok) throw new Error(`Update failed: ${res.statusText}`);
                return res.json();
            })
            .then(({ updatedList }) => {
                // Re-render the concept list
                const conceptListDiv = section.querySelector('.concept-list');
                conceptListDiv.innerHTML = updatedList.map(c => {
                    const bulletsHtml = c.bullets.length ? c.bullets.map(b => `<li>${b}</li>`).join('') : '<li>(No bullets)</li>';
                    return `<div class="concept-item"><strong>${c.name}</strong><ul>${bulletsHtml}</ul></div>`;
                }).join('');

                // Reset state and hide container
                editingConcept = { section: '', originalName: '' };
                container.classList.add('hidden');
            })
            .catch(err => {
                console.error('Error updating concept:', err);
                container.classList.add('hidden');
            });
        } else {
            // Create mode: check for duplicates before creating
            fetch(`/data/${sectionName}_concept.json`)
                .then(res => res.json())
                .then(existingConcepts => {
                    if (existingConcepts.some(c => c.name.toLowerCase() === conceptName.toLowerCase())) {
                        console.warn(`Concept "${conceptName}" already exists, skipping creation.`);
                        container.classList.add('hidden');
                        return;
                    }

                    // Create new concept
                    createConceptOnServer(sectionName, conceptName, bullets.join('\n'));
                    const conceptListDiv = section.querySelector('.concept-list');
                    const bulletsHtml = bullets.length ? bullets.map(b => `<li>${b}</li>`).join('') : '<li>(No bullets)</li>';
                    conceptListDiv.innerHTML += `<div class="concept-item"><strong>${conceptName}</strong><ul>${bulletsHtml}</ul></div>`;
                    container.classList.add('hidden');
                })
                .catch(err => {
                    console.error('Error checking existing concepts:', err);
                    container.classList.add('hidden');
                });
        }
    });

    // Handle search bar and slide toggles
    const clickedInsideSearchBar = e.target.closest('#searchBar');
    const clickedOnSlide = e.target.closest('.slide');
    if (!clickedInsideSearchBar && (searchBar.style.display === 'block' || searchBar.style.display === '')) {
        searchBar.classList.add('hidden');
        searchBar.style.display = 'none';
        sectionInput.value = '';
    }

    if (!clickedOnSlide) {
        document.querySelectorAll('.slide.left-slide, .slide.right-slide').forEach(slide => {
            slide.style.display = 'none';
        });
    }
}, true); // Capture phase to prioritize this handler

// Dark Mode Toggle
document.addEventListener('keydown', (e) => {
    if (e.key !== 'd') return;

    // Check if any interactive elements are open
    const isSearchBarOpen = searchBar.style.display === 'block' || !searchBar.classList.contains('hidden');
    const isProgramEntryOpen = document.querySelector('.program-entry-container:not(.hidden)');
    const isConceptEntryOpen = document.querySelector('.concept-entry-container:not(.hidden)');
    const isCodeModalOpen = !codeViewModal.classList.contains('hidden');
    const isSlideOpen = document.querySelector('.slide[style*="display: block"]');
    const isInputFocused = ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName);
    const isCodeEditable = codeContent.isContentEditable;

    // Only toggle dark mode if no interactive elements are open
    if (isSearchBarOpen || isProgramEntryOpen || isConceptEntryOpen || isCodeModalOpen || isSlideOpen || isInputFocused || isCodeEditable) {
        return;
    }

    e.preventDefault(); // Prevent default behavior of 'd' key
    const body = document.body;
    const isDarkMode = body.classList.toggle('dark-mode');
    
    // Save theme preference to localStorage
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
});

// Apply saved theme on page load
document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
    }
});

// off
const urlMappings = {
     
    'y': 'https://www.youtube.com',
    'm': 'https://mega.nz/fm/zQMh1BgB',
    'g': 'https://mail.google.com/mail/u/0/#inbox', 
    'd': 'https://drive.google.com/drive/my-drive',
    'grok':'https://grok.com/',
    't':'https://translate.google.com/?sl=auto&tl=mr&op=translate',
    'i':'https://www.instagram.com/direct/inbox/?hl=en',
    'n':'https://keep.google.com/#home', 
    'l':'https://chatgpt.com/',
    'w':'https://web.whatsapp.com/',
};

sectionInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;

    const inputValue = sectionInput.value.trim().toLowerCase();
    
    // Skip if the input matches a section name (let existing listener handle it)
    if (inputValue && sectionList.includes(inputValue)) {
        return; // Existing listener in script.js will handle section navigation
    }

    // Check if the input matches a predefined keyword
    if (inputValue in urlMappings) {
        window.open(urlMappings[inputValue], '_blank'); // Open URL in new tab
        searchBar.classList.add('hidden');
        searchBar.style.display = 'none';
        sectionInput.value = '';
        e.stopPropagation(); // Prevent other listeners from interfering
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const searchContainer = document.getElementById('searchContainer');
    const searchIcon = document.getElementById('searchIcon');
    const searchInput = document.getElementById('searchInput');
    const searchResultsBox = document.getElementById('searchResults');

    // Verify DOM elements
    if (!searchContainer || !searchIcon || !searchInput || !searchResultsBox) {
        console.error('Search elements missing. Ensure index.html contains: searchContainer, searchIcon, searchInput, searchResults.');
        return;
    }
    console.log('Search elements found:', { searchContainer, searchIcon, searchInput, searchResultsBox });

    // Close search results when clicking outside
    document.addEventListener('click', (e) => {
        if (!searchContainer.contains(e.target) && !searchIcon.contains(e.target)) {
            searchContainer.classList.add('hidden');
            searchInput.value = '';
            searchResultsBox.style.display = 'none';
            console.log('Search closed due to outside click');
        }
    });

    // Activate search input on icon click
    searchIcon.addEventListener('click', (e) => {
        e.stopPropagation();
        searchContainer.classList.remove('hidden');
        searchInput.focus();
        console.log('Search opened via icon click');
    });

    // Trigger search with 'f' key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'f') {
            const isEditingCode = !codeViewModal.classList.contains('hidden') && codeContent.isContentEditable;
            const isInputFocused = ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName);
            if (isInputFocused || isEditingCode) return;

            e.preventDefault();
            searchContainer.classList.remove('hidden');
            searchInput.value = '';
            searchInput.focus();
            searchResultsBox.style.display = 'none';
            console.log('Search opened via "f" key');
        }
    });

    // Handle search input
    searchInput.addEventListener('input', async (e) => {
        const query = e.target.value.trim().toLowerCase();
        searchResultsBox.innerHTML = '';
        searchResultsBox.style.display = 'none';
        console.log('Search query:', query);

        if (!query) {
            console.log('Empty query, clearing results');
            return;
        }

        try {
            // Fetch sections
            console.log('Fetching sections from /api/sections');
            const sections = await fetch('/api/sections').then(res => {
                if (!res.ok) throw new Error(`Failed to fetch sections: ${res.status}`);
                return res.json();
            });
            console.log('Sections fetched:', sections);

            // Fetch programs and concepts
            const programPromises = sections.map(section => {
                const sectionName = section.trim().toLowerCase();
                return fetch(`/data/${sectionName}_program.json`)
                    .then(res => res.json())
                    .then(programs => {
                        console.log(`Programs for ${sectionName}:`, programs);
                        return { section: sectionName, programs };
                    })
                    .catch(err => {
                        console.warn(`No programs for ${sectionName}:`, err);
                        return { section: sectionName, programs: [] };
                    });
            });
            const conceptPromises = sections.map(section => {
                const sectionName = section.trim().toLowerCase();
                return fetch(`/data/${sectionName}_concept.json`)
                    .then(res => res.json())
                    .then(concepts => {
                        console.log(`Concepts for ${sectionName}:`, concepts);
                        return { section: sectionName, concepts };
                    })
                    .catch(err => {
                        console.warn(`No concepts for ${sectionName}:`, err);
                        return { section: sectionName, concepts: [] };
                    });
            });

            const [programResults, conceptResults] = await Promise.all([
                Promise.all(programPromises),
                Promise.all(conceptPromises)
            ]);
            console.log('Program results:', programResults);
            console.log('Concept results:', conceptResults);

            // Filter matching programs and concepts
            const matchingPrograms = [];
            const matchingConcepts = [];

            programResults.forEach(({ section, programs }) => {
                if (Array.isArray(programs)) {
                    programs.forEach(program => {
                        if (typeof program === 'string' && program.toLowerCase().includes(query)) {
                            matchingPrograms.push({ section, name: program });
                        }
                    });
                }
            });

            conceptResults.forEach(({ section, concepts }) => {
                if (Array.isArray(concepts)) {
                    concepts.forEach(concept => {
                        if (concept.name && concept.name.toLowerCase().includes(query)) {
                            matchingConcepts.push({ section, ...concept });
                        }
                    });
                }
            });

            console.log('Matching programs:', matchingPrograms);
            console.log('Matching concepts:', matchingConcepts);

            // Render search results
            let html = '';
            if (matchingPrograms.length) {
                html += `<h4>🔹 Programs:</h4>${matchingPrograms.map(p => 
                    `<div class="item program-item" data-section="${p.section}" data-name="${p.name}">${p.name}${getFileExtension(p.section)} (${p.section})</div>`
                ).join('')}`;
            }
            if (matchingConcepts.length) {
                html += `<h4>🔸 Concepts:</h4>${matchingConcepts.map(c => 
                    `<div class="item concept-item" data-section="${c.section}" data-name="${c.name}">${c.name} (${c.section})</div>`
                ).join('')}`;
            }
            searchResultsBox.innerHTML = html || '<div>No results found.</div>';
            searchResultsBox.style.display = html ? 'block' : 'none';
            console.log('Rendered search results:', html || 'No results');
        } catch (err) {
            console.error('Search error:', err);
            searchResultsBox.innerHTML = '<div>Error loading search results.</div>';
            searchResultsBox.style.display = 'block';
        }
    });

    // Handle clicks on search results
    searchResultsBox.addEventListener('click', (e) => {
        e.stopPropagation();
        const programItem = e.target.classList.contains('program-item') ? e.target : null;
        const conceptItem = e.target.classList.contains('concept-item') ? e.target : null;

        if (programItem) {
            const sectionName = programItem.dataset.section;
            const programName = programItem.dataset.name;
            console.log(`Opening program: ${programName} in section: ${sectionName}`);
            showSection(sectionName);
            const sectionDiv = document.querySelector(`.section[data-section-name="${sectionName}"]`);
            const extension = getFileExtension(sectionName);
            const filePath = `/data/${sectionName}_program/${programName}${extension}`;

            fetch(filePath)
                .then(res => {
                    if (!res.ok) throw new Error(`File not found: ${filePath}`);
                    return res.text();
                })
                .then(code => {
                    codeContent.textContent = code;
                    codeContent.contentEditable = "false";
                    codeViewModal.classList.remove('hidden');
                    currentEditing.sectionName = sectionName;
                    currentEditing.programName = programName;
                    console.log(`Program ${programName} loaded in modal`);
                })
                .catch(err => {
                    console.error(`Error loading program ${programName}:`, err);
                    codeContent.textContent = '⚠️ Unable to load the code file.';
                    codeViewModal.classList.remove('hidden');
                });
        }

        if (conceptItem) {
            const sectionName = conceptItem.dataset.section;
            const conceptName = conceptItem.dataset.name;
            console.log(`Opening concept: ${conceptName} in section: ${sectionName}`);
            showSection(sectionName);
            const sectionDiv = document.querySelector(`.section[data-section-name="${sectionName}"]`);
            const conceptListDiv = sectionDiv.querySelector('.concept-list');
            const conceptDiv = [...conceptListDiv.querySelectorAll('.concept-item')].find(
                div => div.querySelector('strong').textContent === conceptName
            );

            if (conceptDiv) {
                const bullets = [...conceptDiv.querySelectorAll('li')].map(li => li.textContent.trim());
                editingConcept = { section: sectionName, originalName: conceptName };
                toggleConceptEntry(sectionDiv);
                const container = sectionDiv.querySelector('.concept-entry-container');
                container.querySelector('.concept-name-input').value = conceptName;
                container.querySelector('.concept-bullets-input').value = bullets.join('\n');
                console.log(`Concept ${conceptName} loaded for editing`);
            } else {
                console.error(`Concept "${conceptName}" not found in section "${sectionName}"`);
            }
        }

        searchResultsBox.style.display = 'none';
        searchInput.value = '';
        searchContainer.classList.add('hidden');
    });

    // Handle Enter key for external search
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.stopPropagation();
            const query = searchInput.value.trim();
            console.log('Enter pressed, query:', query);
            if (query && !searchResultsBox.innerHTML.includes('program-item') && !searchResultsBox.innerHTML.includes('concept-item')) {
                console.log('No results, opening Google search for:', query);
                window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank');
            }
            searchContainer.classList.add('hidden');
            searchInput.value = '';
            searchResultsBox.style.display = 'none';
        }
    });
});








 





























