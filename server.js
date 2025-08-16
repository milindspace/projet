const express = require('express');
const app = express();
const path = require('path');
const fs = require('fs');

const dataFolder = path.join(__dirname, 'data');

function ensureSectionFiles() {
    const sectionListPath = path.join(dataFolder, 'section.json');
    if (!fs.existsSync(sectionListPath)) {
        fs.writeFileSync(sectionListPath, JSON.stringify([]));
    }
    const sectionList = JSON.parse(fs.readFileSync(sectionListPath, 'utf-8'));

    sectionList.forEach(sectionName => {
        const safeName = sectionName.trim().toLowerCase();
        const filesToCheck = [
            `${safeName}_program.json`,
            `${safeName}_concept.json`
        ];

        filesToCheck.forEach(file => {
            const filePath = path.join(dataFolder, file);
            if (!fs.existsSync(filePath)) {
                fs.writeFileSync(filePath, JSON.stringify([]));
            }
        });

        const programFolder = path.join(dataFolder, `${safeName}_program`);
        if (!fs.existsSync(programFolder)) {
            fs.mkdirSync(programFolder, { recursive: true });
        }
    });
}

ensureSectionFiles();

app.use(express.static(__dirname));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/sections', (req, res) => {
    const sectionListPath = path.join(dataFolder, 'section.json');
    fs.readFile(sectionListPath, 'utf-8', (err, data) => {
        if (err) {
            console.error('Error reading section list:', err);
            return res.status(500).json({ error: 'Unable to load section list' });
        }
        res.json(JSON.parse(data));
    });
});

app.post('/api/create-program', (req, res) => {
    const { sectionName, programName, programCode } = req.body;
    const safeSectionName = sectionName.trim().toLowerCase();
    const extension = getFileExtension(safeSectionName);
    const programFilePath = path.join(dataFolder, `${safeSectionName}_program`, `${programName}${extension}`);

    fs.writeFile(programFilePath, programCode, (err) => {
        if (err) {
            console.error('Error writing program file:', err);
            return res.status(500).json({ error: `Error creating program file: ${err.message}` });
        }
        updateProgramList(safeSectionName, programName, (updateErr) => {
            if (updateErr) {
                console.error('Error updating program list:', updateErr);
                return res.status(500).json({ error: `Error updating program list: ${updateErr.message}` });
            }
            res.json({ message: `Successfully created ${programFilePath}` });
        });
    });
});

app.post('/api/create-concept', (req, res) => {
    console.log('Received /api/create-concept POST:', req.body);

    const { sectionName, conceptName, conceptBullets } = req.body;

    if (!sectionName || !conceptName) {
        console.error('Missing required fields in /api/create-concept:', req.body);
        return res.status(400).json({ error: 'Missing required fields: sectionName, conceptName' });
    }

    const safeSectionName = sectionName.trim().toLowerCase();
    const conceptListPath = path.join(dataFolder, `${safeSectionName}_concept.json`);

    // Normalize bullets: convert to array, handle empty input
    const normalizedBullets = conceptBullets
        ? (Array.isArray(conceptBullets) 
            ? conceptBullets.map(b => b.trim()).filter(Boolean) 
            : conceptBullets.split('\n').map(b => b.trim()).filter(Boolean))
        : [];

    fs.readFile(conceptListPath, 'utf-8', (err, data) => {
        let list = [];
        if (err) {
            if (err.code === 'ENOENT') {
                console.warn(`Concept file not found, creating new: ${conceptListPath}`);
            } else {
                console.error('Error reading concept file:', err);
                return res.status(500).json({ error: 'Error reading concept file' });
            }
        } else {
            try {
                list = JSON.parse(data);
            } catch (parseErr) {
                console.error('Error parsing concept JSON:', parseErr);
                return res.status(500).json({ error: 'Error parsing concept file' });
            }
        }

        // Check for duplicate concept name
        const existingConcept = list.find(c => c.name.toLowerCase() === conceptName.toLowerCase());
        if (existingConcept) {
            console.log(`Concept "${conceptName}" already exists, skipping creation.`);
            return res.status(409).json({ error: `Concept "${conceptName}" already exists` });
        }

        // Add new concept
        list.push({ name: conceptName, bullets: normalizedBullets });

        fs.writeFile(conceptListPath, JSON.stringify(list, null, 2), (writeErr) => {
            if (writeErr) {
                console.error('Error writing concept file:', writeErr);
                return res.status(500).json({ error: 'Error writing concept file' });
            }
            console.log(`Concept saved successfully in ${conceptListPath}`);
            res.json({ message: 'Concept saved successfully.', updatedList: list });
        });
    });
});

app.post('/api/update-concept', (req, res) => {
    const { sectionName, originalName, conceptName, conceptBullets } = req.body;

    if (!sectionName || !originalName || !conceptName) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const safeSectionName = sectionName.trim().toLowerCase();
    const conceptListPath = path.join(dataFolder, `${safeSectionName}_concept.json`);

    fs.readFile(conceptListPath, 'utf-8', (err, data) => {
        if (err) {
            console.error('Error reading concept file for update:', err);
            return res.status(500).json({ error: 'Error reading concept file' });
        }

        let list;
        try {
            list = JSON.parse(data);
        } catch (parseErr) {
            console.error('Error parsing concept file for update:', parseErr);
            return res.status(500).json({ error: 'Error parsing concept file' });
        }

        const index = list.findIndex(c => c.name === originalName);
        if (index === -1) {
            return res.status(404).json({ error: 'Concept not found to update' });
        }

        // Check for duplicate concept name (excluding the original)
        const duplicate = list.find(c => c.name.toLowerCase() === conceptName.toLowerCase() && c.name !== originalName);
        if (duplicate) {
            console.log(`Concept "${conceptName}" already exists, cannot update.`);
            return res.status(409).json({ error: `Concept "${conceptName}" already exists` });
        }

        list[index] = {
            name: conceptName,
            bullets: conceptBullets
                ? (Array.isArray(conceptBullets)
                    ? conceptBullets.map(b => b.trim()).filter(Boolean)
                    : conceptBullets.split('\n').map(b => b.trim()).filter(Boolean))
                : []
        };

        fs.writeFile(conceptListPath, JSON.stringify(list, null, 2), (writeErr) => {
            if (writeErr) {
                console.error('Error writing updated concept:', writeErr);
                return res.status(500).json({ error: 'Error writing concept file' });
            }

            res.json({ message: 'Concept updated successfully.', updatedList: list });
        });
    });
});

function getFileExtension(sectionName) {
    switch (sectionName) {
        case 'java': return '.java';
        case 'c': return '.c';
        case 'sql': return '.sql';
        default: return '';
    }
}

function updateProgramList(sectionName, programName, callback) {
    const listPath = path.join(dataFolder, `${sectionName}_program.json`);
    fs.readFile(listPath, 'utf-8', (err, data) => {
        let list = [];
        if (!err && data) {
            try {
                list = JSON.parse(data);
            } catch (parseErr) {
                return callback(parseErr);
            }
        }
        if (!list.includes(programName)) {
            list.push(programName);
            fs.writeFile(listPath, JSON.stringify(list, null, 2), callback);
        } else {
            callback(null);
        }
    });
}
















 
















































const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});