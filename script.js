
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// =====================================================
// 1. HTML ELEMENTS
// =====================================================

const viewer = document.getElementById("viewer");
const loading = document.getElementById("loading");

const componentName = document.getElementById("component-name");
const componentDescription = document.getElementById("component-description");

if (!viewer) {
    throw new Error("3D viewer was not found.");
}

function getElement(id) {
    return document.getElementById(id);
}

function addClick(id, callback) {
    const element = getElement(id);
    if (element) element.addEventListener("click", callback);
}

// =====================================================
// 2. THREE.JS SCENE
// =====================================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x172333);

const camera = new THREE.PerspectiveCamera(
    45,
    viewer.clientWidth / Math.max(viewer.clientHeight, 1),
    0.01,
    1000
);

camera.position.set(2, -3, 2);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(
    Math.max(viewer.clientWidth, 1),
    Math.max(viewer.clientHeight, 1)
);

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

viewer.appendChild(renderer.domElement);

// =====================================================
// 3. LIGHTING
// =====================================================

scene.add(new THREE.AmbientLight(0xffffff, 1.5));

const mainLight = new THREE.DirectionalLight(0xffffff, 2);
mainLight.position.set(3, -4, 5);
scene.add(mainLight);

const backLight = new THREE.DirectionalLight(0x8abaff, 1);
backLight.position.set(-3, 3, 2);
scene.add(backLight);

// =====================================================
// 4. ORBIT CONTROLS
// =====================================================

const controls = new OrbitControls(camera, renderer.domElement);

controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enableZoom = true;
controls.enablePan = true;

let computerModel = null;

const originalCameraPosition = new THREE.Vector3();
const originalTarget = new THREE.Vector3();

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// =====================================================
// 5. COMPONENT INFORMATION
// =====================================================

const components = {
    motherboard: {
        name: "Motherboard",
        description:
            "The main circuit board connecting the CPU, RAM, storage and other computer components.",
        tag: "motherboard"
    },

    cpu: {
        name: "CPU",
        description:
            "The Central Processing Unit executes instructions and performs calculations.",
        tag: "cpu"
    },

    ram: {
        name: "RAM",
        description:
            "Random Access Memory temporarily stores data used by running programs.",
        tag: "ram"
    },

    gpu: {
        name: "GPU",
        description:
            "The Graphics Processing Unit processes graphics and visual information.",
        tag: "gpu"
    },

    psu: {
        name: "Power Supply Unit",
        description:
            "The PSU converts electrical power into suitable power for computer components.",
        tag: "psu"
    },

    storage: {
        name: "HDD / SSD",
        description:
            "Storage devices save the operating system, applications and user files.",
        tag: "storage"
    },

    fan: {
        name: "Cooling System",
        description:
            "Cooling fans move air through the case to help control temperature.",
        tag: "cooling"
    },

    panel: {
        name: "Removable Side Panel",
        description:
            "The removable side panel protects the internal computer components.",
        tag: "side_panel"
    }
};

// =====================================================
// 6. NAME NORMALIZATION AND COMPONENT MATCHING
// =====================================================

function normalizeName(name) {
    return (name || "")
        .toLowerCase()
        .replace(/[\s-]+/g, "_")
        .trim();
}

function getWebsiteKey(tag) {
    const mapping = {
        motherboard: "motherboard",
        cpu: "cpu",
        ram: "ram",
        gpu: "gpu",
        storage: "storage",
        psu: "psu",
        cooling: "fan",
        side_panel: "panel"
    };

    return mapping[tag] || null;
}

function identifyObject(object) {
    if (!object) return null;

    // Use Blender custom properties exported into the GLB.
    const tag = object.userData?.training_component;

    if (tag) {
        const key = getWebsiteKey(tag);
        if (key) return key;
    }

    // Fallback: identify using Blender object names.
    const name = normalizeName(object.name);

    if (
        name === "removable_side_panel_(displayed_open)" ||
        name === "side_panel_inset"
    ) {
        return "panel";
    }

    if (
        name.startsWith("cpu_package") ||
        name.startsWith("cpu_label") ||
        name.startsWith("cpu_cooling_fan")
    ) {
        return "cpu";
    }

    if (
        name.startsWith("ram_module") ||
        name.startsWith("ram_contact")
    ) {
        return "ram";
    }

    if (
        name.startsWith("graphics_card_body") ||
        name.startsWith("gpu_metal_backplate") ||
        name.startsWith("gpu_fan") ||
        name.startsWith("gpu_label") ||
        name.startsWith("rear_|_gpu")
    ) {
        return "gpu";
    }

    if (
        name.startsWith("2.5_inch_ssd") ||
        name.startsWith("ssd_label") ||
        name.startsWith("3.5_inch_hard_drive") ||
        name.startsWith("m.2_ssd_board") ||
        name.startsWith("m.2_memory_chip")
    ) {
        return "storage";
    }

    if (
        name.startsWith("power_supply_unit") ||
        name.startsWith("psu_cooling_fan") ||
        name.startsWith("psu_label")
    ) {
        return "psu";
    }

    if (
        name === "motherboard_pcb" ||
        name.startsWith("pcb_trace") ||
        name.startsWith("cpu_socket") ||
        name.startsWith("dimm_ram_slot")
    ) {
        return "motherboard";
    }

    if (
        name.startsWith("rear_|_exhaust_fan") ||
        name.startsWith("rear_|_fan_grille")
    ) {
        return "fan";
    }

    return null;
}

// =====================================================
// 7. GET ALL COMPONENT OBJECTS
// =====================================================

function getComponentObjects(key) {
    if (!computerModel || !components[key]) return [];

    const result = [];

    computerModel.traverse(object => {
        if (identifyObject(object) === key) {
            result.push(object);
        }
    });

    return result;
}

function findComponent(key) {
    return getComponentObjects(key)[0] || null;
}

// =====================================================
// 8. DISPLAY COMPONENT INFORMATION
// =====================================================

function showComponent(key) {
    const component = components[key];

    if (!component) return;

    if (componentName) {
        componentName.textContent = component.name;
    }

    if (componentDescription) {
        componentDescription.textContent = component.description;
    }
}

// =====================================================
// 9. LOAD 3D COMPUTER MODEL
// =====================================================

const loader = new GLTFLoader();

loader.load(
    "./models/project3060.glb",

    function(gltf) {
        computerModel = gltf.scene;
        scene.add(computerModel);

        const modelBox = new THREE.Box3().setFromObject(computerModel);
        const size = modelBox.getSize(new THREE.Vector3());
        const center = modelBox.getCenter(new THREE.Vector3());

        computerModel.position.sub(center);

        const maxDimension = Math.max(
            size.x,
            size.y,
            size.z,
            0.1
        );

        const distance = maxDimension * 2.5;

        camera.position.set(
            distance,
            -distance * 1.5,
            distance * 1.1
        );

        camera.near = Math.max(maxDimension / 1000, 0.001);
        camera.far = maxDimension * 100;
        camera.updateProjectionMatrix();

        controls.target.set(0, 0, 0);
        controls.update();

        originalCameraPosition.copy(camera.position);
        originalTarget.copy(controls.target);

        if (loading) loading.style.display = "none";

        console.log("3D Computer Model Loaded Successfully!");
        console.log("MODEL OBJECTS AND TRAINING TAGS:");

        computerModel.traverse(object => {
            console.log(
                object.name,
                object.userData?.training_component || "No training tag"
            );
        });

        Object.keys(components).forEach(key => {
            console.log(
                components[key].name + ":",
                getComponentObjects(key).length,
                "objects found"
            );
        });
    },

    function(progress) {
        if (loading && progress.total > 0) {
            const percent = Math.round(
                (progress.loaded / progress.total) * 100
            );

            loading.textContent = "Loading Model: " + percent + "%";
        }
    },

    function(error) {
        console.error("MODEL LOADING ERROR:", error);

        if (loading) {
            loading.textContent =
                "Model loading failed. Check models/project3060.glb.";
        }
    }
);

// =====================================================
// 10. COMPONENT IDENTIFICATION BY CLICKING
// IGNORE HIDDEN OBJECTS
// =====================================================

function isObjectVisible(object) {
    let current = object;

    while (current) {
        if (!current.visible) return false;
        current = current.parent;
    }

    return true;
}

renderer.domElement.addEventListener("click", function(event) {
    if (!computerModel) return;

    const rect = renderer.domElement.getBoundingClientRect();

    if (rect.width === 0 || rect.height === 0) return;

    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    const hits = raycaster.intersectObject(computerModel, true);

    // Hidden side-panel objects cannot block component selection.
    const visibleHits = hits.filter(hit => isObjectVisible(hit.object));

    if (visibleHits.length === 0) return;

    // Check all visible hits until a recognized component is found.
    for (const hit of visibleHits) {
        let object = hit.object;

        while (object && object !== computerModel) {
            const key = identifyObject(object);

            if (key) {
                showComponent(key);

                console.log(
                    "Selected component:",
                    components[key].name,
                    "Object:",
                    object.name
                );

                return;
            }

            object = object.parent;
        }
    }

    if (componentName) {
        componentName.textContent =
            visibleHits[0].object.name || "Computer Component";
    }

    if (componentDescription) {
        componentDescription.textContent =
            "This is a part of the computer model. Explore its position and function.";
    }
});

// =====================================================
// 11. REMOVE AND INSTALL SIDE PANEL
// INCLUDING SIDE PANEL INSET
// =====================================================

function removeSidePanel() {
    const panels = getComponentObjects("panel");

    if (panels.length === 0) {
        alert("Side panel objects not found. Check Blender object names.");
        console.error("Side panel objects not found.");
        return;
    }

    panels.forEach(panel => {
        panel.visible = false;
    });

    console.log(
        "Side panel and inset removed:",
        panels.map(panel => panel.name)
    );
}

function installSidePanel() {
    const panels = getComponentObjects("panel");

    if (panels.length === 0) {
        alert("Side panel objects not found. Check Blender object names.");
        console.error("Side panel objects not found.");
        return;
    }

    panels.forEach(panel => {
        panel.visible = true;
    });

    console.log(
        "Side panel and inset installed:",
        panels.map(panel => panel.name)
    );
}

addClick("remove-panel", removeSidePanel);
addClick("install-panel", installSidePanel);

// =====================================================
// 12. GENERAL COMPONENT REMOVE AND INSTALL
// =====================================================

const componentSelect = getElement("component-operation");
const assemblyFeedback = getElement("assembly-feedback");

function operateComponent(visible) {
    if (!componentSelect) {
        console.error("Component selection element not found.");
        return;
    }

    const key = componentSelect.value;

    if (!components[key]) {
        if (assemblyFeedback) {
            assemblyFeedback.textContent =
                "Please select a valid component.";
        }
        return;
    }

    if (key === "panel") {
        if (visible) {
            installSidePanel();
        } else {
            removeSidePanel();
        }

        if (assemblyFeedback) {
            assemblyFeedback.textContent = visible
                ? "Side panel installed successfully."
                : "Side panel removed successfully.";
        }

        return;
    }

    const objects = getComponentObjects(key);

    if (objects.length === 0) {
        if (assemblyFeedback) {
            assemblyFeedback.textContent =
                components[key].name +
                " not found. Check Blender names and tags.";
            assemblyFeedback.style.color = "red";
        }

        console.warn("Component objects not found:", key);
        return;
    }

    objects.forEach(object => {
        object.visible = visible;
    });

    const message =
        components[key].name +
        (visible ? " installed successfully." : " removed successfully.");

    if (assemblyFeedback) {
        assemblyFeedback.textContent = message;
        assemblyFeedback.style.color = visible ? "green" : "red";
    }

    console.log(message, objects.map(object => object.name));
}

addClick("remove-component", function() {
    operateComponent(false);
});

addClick("install-component", function() {
    operateComponent(true);
});

// =====================================================
// 13. COMPONENT GUIDE BUTTONS
// =====================================================

document.querySelectorAll(".component-select").forEach(button => {
    button.addEventListener("click", function() {
        const key = button.dataset.component;

        showComponent(key);

        const objects = getComponentObjects(key);

        if (componentDescription && components[key]) {
            componentDescription.textContent += objects.length > 0
                ? " Found " + objects.length + " model objects."
                : " The component was not found in the current model.";
        }

        navigateTo("home");
    });
});

// =====================================================
// 14. RESET CAMERA
// =====================================================

addClick("reset-view", function() {
    if (!computerModel) return;

    camera.position.copy(originalCameraPosition);
    controls.target.copy(originalTarget);
    controls.update();

    if (componentName) {
        componentName.textContent = "Select a component.";
    }

    if (componentDescription) {
        componentDescription.textContent =
            "Click a component to learn about its function.";
    }
});

// =====================================================
// 15. NAVIGATION
// =====================================================

function navigateTo(targetPage) {
    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.remove("active");
    });

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const button = document.querySelector(
        '.nav-btn[data-page="' + targetPage + '"]'
    );

    const page = document.getElementById(targetPage);

    if (button) button.classList.add("active");
    if (page) page.classList.add("active");

    if (targetPage === "home") {
        setTimeout(resizeViewer, 50);
    }
}

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", function() {
        navigateTo(button.dataset.page);
    });
});

// =====================================================
// 16. TROUBLESHOOTING
// =====================================================

document.querySelectorAll(".problem").forEach(problem => {
    const buttons = problem.querySelectorAll(".answer");
    const feedback = problem.querySelector(".feedback");

    buttons.forEach(button => {
        button.addEventListener("click", function() {
            buttons.forEach(btn => {
                btn.disabled = true;
            });

            if (button.dataset.correct === "true") {
                if (feedback) {
                    feedback.textContent = "Correct! Well done.";
                    feedback.style.color = "green";
                }
            } else {
                if (feedback) {
                    feedback.textContent =
                        "Incorrect. Review the problem and solution.";
                    feedback.style.color = "red";
                }
            }
        });
    });
});

// =====================================================
// 17. OPERATING SYSTEM INSTALLATION
// =====================================================

const osSteps = [
    {
        title: "Step 1: Prepare Installation Media",
        description:
            "Prepare a bootable USB containing the operating system installation files. Back up important data first."
    },
    {
        title: "Step 2: Check System Requirements",
        description:
            "Check processor, RAM, storage and other hardware requirements."
    },
    {
        title: "Step 3: Boot From USB",
        description:
            "Connect the bootable USB and select it using the computer's boot menu."
    },
    {
        title: "Step 4: Select Language",
        description:
            "Choose the required language, time format and keyboard layout."
    },
    {
        title: "Step 5: Select Installation Drive",
        description:
            "Carefully select the target storage drive. Formatting a drive can erase data."
    },
    {
        title: "Step 6: Install Operating System",
        description:
            "Follow the installer instructions and wait for the installation process to complete."
    },
    {
        title: "Step 7: Complete Installation",
        description:
            "Configure user settings, install drivers, apply updates and test the computer."
    }
];

let osIndex = 0;

function showOSStep() {
    const count = getElement("os-step-count");
    const title = getElement("os-step-title");
    const description = getElement("os-step-description");
    const feedback = getElement("os-feedback");
    const previous = getElement("os-previous");
    const next = getElement("os-next");

    if (!count || !title || !description || !next) return;

    count.textContent = "Step " + (osIndex + 1) + " of " + osSteps.length;
    title.textContent = osSteps[osIndex].title;
    description.textContent = osSteps[osIndex].description;

    if (feedback) {
        feedback.textContent =
            osIndex === osSteps.length - 1
                ? "You completed the OS installation learning process."
                : "";
    }

    if (previous) previous.disabled = osIndex === 0;

    next.textContent =
        osIndex === osSteps.length - 1 ? "Restart" : "Next Step";
}

addClick("os-next", function() {
    if (osIndex < osSteps.length - 1) {
        osIndex++;
    } else {
        osIndex = 0;
    }

    showOSStep();
});

addClick("os-previous", function() {
    if (osIndex > 0) osIndex--;
    showOSStep();
});

showOSStep();

// =====================================================
// 18. PREVENTIVE MAINTENANCE
// =====================================================

const maintenanceInputs = document.querySelectorAll(
    "#maintenance-list input[type='checkbox']"
);

function updateMaintenance() {
    let completed = 0;

    maintenanceInputs.forEach(input => {
        if (input.checked) completed++;
    });

    const total = maintenanceInputs.length;

    const count = getElement("maintenance-count");
    const progress = getElement("maintenance-progress");

    if (count) {
        count.textContent = completed + " of " + total + " tasks completed";
    }

    if (progress) {
        progress.style.width =
            (total > 0 ? (completed / total) * 100 : 0) + "%";
    }

    try {
        localStorage.setItem(
            "virtualLabMaintenance",
            JSON.stringify([...maintenanceInputs].map(input => input.checked))
        );
    } catch (error) {
        console.warn("Could not save maintenance checklist.", error);
    }
}

try {
    const saved = JSON.parse(
        localStorage.getItem("virtualLabMaintenance") || "[]"
    );

    maintenanceInputs.forEach((input, index) => {
        input.checked = !!saved[index];
    });
} catch (error) {
    console.warn("Could not load saved checklist.", error);
}

maintenanceInputs.forEach(input => {
    input.addEventListener("change", updateMaintenance);
});

addClick("reset-maintenance", function() {
    maintenanceInputs.forEach(input => {
        input.checked = false;
    });

    updateMaintenance();
});

updateMaintenance();

// =====================================================
// 19. QUIZ SYSTEM
// =====================================================

const questions = [
    {
        question: "1. Which component is called the brain of the computer?",
        options: ["RAM", "CPU", "Hard Disk", "Power Supply"],
        answer: 1
    },
    {
        question: "2. Which component temporarily stores data?",
        options: ["RAM", "SSD", "Monitor", "Power Supply"],
        answer: 0
    },
    {
        question: "3. Which component supplies power?",
        options: ["GPU", "CPU", "PSU", "RAM"],
        answer: 2
    },
    {
        question: "4. What is the main function of a cooling fan?",
        options: ["Store files", "Control heat", "Process data", "Display images"],
        answer: 1
    },
    {
        question: "5. Which device stores data using flash memory?",
        options: ["SSD", "CPU", "RAM", "Fan"],
        answer: 0
    },
    {
        question: "6. What should you do before opening a computer?",
        options: [
            "Leave it running",
            "Disconnect power",
            "Format the drive",
            "Remove the monitor"
        ],
        answer: 1
    },
    {
        question: "7. What is the function of a motherboard?",
        options: [
            "Connect components",
            "Print documents",
            "Cool the room",
            "Store electricity"
        ],
        answer: 0
    },
    {
        question: "8. What should you check if there is no display?",
        options: [
            "Monitor power and cable",
            "Keyboard language",
            "Wallpaper",
            "Hard disk files"
        ],
        answer: 0
    },
    {
        question: "9. Why is preventive maintenance important?",
        options: [
            "Increase dust",
            "Reduce failures and overheating",
            "Delete data",
            "Disable updates"
        ],
        answer: 1
    },
    {
        question: "10. What should you do before formatting a drive?",
        options: [
            "Back up important data",
            "Remove the mouse",
            "Change wallpaper",
            "Disconnect the keyboard"
        ],
        answer: 0
    }
];

let currentQuestion = 0;
let score = 0;
let answered = false;
let quizFinished = false;

const questionElement = getElement("question");
const optionsElement = getElement("options");
const quizFeedback = getElement("quiz-feedback");
const nextButton = getElement("next-question");
const scoreElement = getElement("score");

function showQuestion() {
    if (!questionElement || !optionsElement || !nextButton) return;

    answered = false;
    quizFinished = false;

    const question = questions[currentQuestion];
    const counter = getElement("quiz-counter");

    if (counter) {
        counter.textContent =
            "Question " + (currentQuestion + 1) + " of " + questions.length;
    }

    questionElement.textContent = question.question;
    optionsElement.innerHTML = "";

    if (quizFeedback) quizFeedback.textContent = "";
    if (scoreElement) scoreElement.textContent = "Score: " + score;

    question.options.forEach((option, index) => {
        const button = document.createElement("button");
        button.textContent = option;

        button.addEventListener("click", function() {
            if (answered) return;

            answered = true;

            if (index === question.answer) {
                score++;

                if (quizFeedback) {
                    quizFeedback.textContent = "Correct Answer!";
                    quizFeedback.style.color = "green";
                }
            } else {
                if (quizFeedback) {
                    quizFeedback.textContent =
                        "Incorrect! Correct answer: " +
                        question.options[question.answer];

                    quizFeedback.style.color = "red";
                }
            }

            optionsElement.querySelectorAll("button").forEach(btn => {
                btn.disabled = true;
            });

            if (scoreElement) {
                scoreElement.textContent = "Score: " + score;
            }

            nextButton.disabled = false;
            nextButton.textContent =
                currentQuestion === questions.length - 1
                    ? "Show Result"
                    : "Next Question";
        });

        optionsElement.appendChild(button);
    });

    nextButton.disabled = true;
    nextButton.textContent = "Next Question";
}

if (nextButton) {
    nextButton.addEventListener("click", function() {
        if (quizFinished) {
            currentQuestion = 0;
            score = 0;
            showQuestion();
            return;
        }

        if (!answered) return;

        if (currentQuestion < questions.length - 1) {
            currentQuestion++;
            showQuestion();
        } else {
            quizFinished = true;

            questionElement.textContent = "Quiz Completed!";
            optionsElement.innerHTML = "";

            if (quizFeedback) {
                quizFeedback.textContent =
                    "You have completed all quiz questions.";
            }

            if (scoreElement) {
                scoreElement.textContent =
                    "Final Score: " + score + " / " + questions.length;
            }

            nextButton.textContent = "Restart Quiz";
            nextButton.disabled = false;
        }
    });
}

showQuestion();

// =====================================================
// 20. RESPONSIVE VIEWER
// =====================================================

function resizeViewer() {
    const width = viewer.clientWidth;
    const height = viewer.clientHeight;

    if (width === 0 || height === 0) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
}

window.addEventListener("resize", resizeViewer);

// =====================================================
// 21. ANIMATION LOOP
// =====================================================

function animate() {
    requestAnimationFrame(animate);

    controls.update();
    renderer.render(scene, camera);
}

animate();

console.log("Virtual Computer Maintenance Lab Started Successfully!");
