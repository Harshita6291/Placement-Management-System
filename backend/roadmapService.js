/**
 * roadmapService.js
 * --------------------------------------------------
 * Modular Career Roadmap Generator using Google Gemini API.
 * ONLY used for career roadmap generation — does NOT touch
 * ATS logic, FastAPI ML code, or any other project logic.
 * --------------------------------------------------
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });

// ---------------------------------------------------------------------------
// Gemini Client Initialization
// ---------------------------------------------------------------------------
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').replace(/^['"]|['"]$/g, '').trim();
let geminiModel = null;

if (GEMINI_API_KEY) {
    try {
        const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
        geminiModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        console.log('[RoadmapService] Gemini model (gemini-1.5-flash) initialized.');
    } catch (err) {
        console.error('[RoadmapService] Failed to initialize Gemini:', err.message);
    }
} else {
    console.warn('[RoadmapService] GEMINI_API_KEY not set. Roadmap generation will use fallback.');
}

// ---------------------------------------------------------------------------
// Prompt Builder
// ---------------------------------------------------------------------------
function buildPrompt({ skills, ats_score, placement_probability, role }) {
    return `
You are an expert career counselor and placement strategist for engineering students in India.

A student has the following profile:
- Skills: ${Array.isArray(skills) ? skills.join(', ') : 'Not specified'}
- ATS Resume Score: ${ats_score}/100
- ML-Predicted Placement Probability: ${placement_probability}%
- Target Role: ${role}

Based on this data, generate a DETAILED and ACTIONABLE career roadmap specifically for the role of "${role}".

You MUST respond with ONLY a valid JSON object (no markdown, no explanation, no extra text).
The JSON must follow this EXACT structure:

{
  "role_title": "${role}",
  "career_goal": "A specific, realistic career goal statement for this student for this role",
  "system_match": <number between 0-100 representing how well the student's skills match this specific role>,
  "skill_gaps": ["skill1", "skill2", "skill3"],
  "learning_plan_3_months": [
    "Week 1-2: <specific action>",
    "Week 3-4: <specific action>",
    "Month 2: <specific action>",
    "Month 3: <specific action>"
  ],
  "learning_plan_6_months": [
    "Month 4: <specific action>",
    "Month 5: <specific action>",
    "Month 6: <specific action>"
  ],
  "project_suggestions": [
    {"title": "Project Name", "description": "What to build and why it matters"},
    {"title": "Project Name", "description": "What to build and why it matters"}
  ],
  "certifications": [
    {"name": "Certification Name", "provider": "Platform", "priority": "high/medium/low"},
    {"name": "Certification Name", "provider": "Platform", "priority": "high/medium/low"}
  ],
  "job_preparation_strategy": "A detailed paragraph about interview preparation and job search strategy tailored to this role"
}

IMPORTANT RULES:
1. Return ONLY the JSON object — no markdown fences, no backticks, no explanation.
2. Be specific — reference the student's actual skills and the specific role.
`;
}

// ---------------------------------------------------------------------------
// Response Cleaner — strips markdown fences, BOM, and other noise
// ---------------------------------------------------------------------------
function cleanGeminiResponse(raw) {
    if (!raw || typeof raw !== 'string') return '';

    let cleaned = raw.trim();

    // Remove BOM
    cleaned = cleaned.replace(/^\uFEFF/, '');

    // Remove markdown code fences (```json ... ``` or ``` ... ```)
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/i, '');
    cleaned = cleaned.replace(/\n?```\s*$/i, '');

    // Remove leading/trailing whitespace again
    cleaned = cleaned.trim();

    // Try to extract JSON object if there's surrounding text
    const jsonStart = cleaned.indexOf('{');
    const jsonEnd = cleaned.lastIndexOf('}');
    if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
        cleaned = cleaned.substring(jsonStart, jsonEnd + 1);
    }

    return cleaned;
}

// ---------------------------------------------------------------------------
// Safe JSON Parser with validation
// ---------------------------------------------------------------------------
function parseRoadmapJSON(text) {
    const cleaned = cleanGeminiResponse(text);
    if (!cleaned) return null;

    try {
        const parsed = JSON.parse(cleaned);

        // Validate required fields exist
        const requiredFields = [
            'role_title', 'career_goal', 'system_match', 'skill_gaps',
            'learning_plan_3_months', 'learning_plan_6_months',
            'project_suggestions', 'certifications', 'job_preparation_strategy'
        ];

        for (const field of requiredFields) {
            if (!(field in parsed)) {
                parsed[field] = getDefaultFieldValue(field);
            }
        }

        // Ensure system_match is a number
        if (typeof parsed.system_match !== 'number') {
            parsed.system_match = parseInt(parsed.system_match, 10) || 50;
        }
        parsed.system_match = Math.max(0, Math.min(100, parsed.system_match));

        return parsed;
    } catch (err) {
        console.error('[RoadmapService] JSON parse failed:', err.message);
        return null;
    }
}

function getDefaultFieldValue(field) {
    const defaults = {
        role_title: 'Software Engineer',
        career_goal: '',
        system_match: 50,
        skill_gaps: [],
        learning_plan_3_months: [],
        learning_plan_6_months: [],
        project_suggestions: [],
        certifications: [],
        job_preparation_strategy: ''
    };
    return defaults[field] ?? null;
}

// ---------------------------------------------------------------------------
// Fallback Roadmap Generator — used when Gemini fails or is unavailable
// ---------------------------------------------------------------------------
function generateFallbackRoadmap({ skills, ats_score, placement_probability, role }) {
    const skillList = Array.isArray(skills) ? skills : [];
    const targetRole = role || 'Software Engineer';
    const score = placement_probability || 0;

    const roleSkillMap = {
        'Software Engineer': ['Data Structures', 'Algorithms', 'System Design', 'Git', 'SQL'],
        'Full Stack Developer': ['React', 'Node.js', 'MongoDB', 'REST APIs', 'Docker'],
        'Data Scientist': ['Python', 'Pandas', 'Machine Learning', 'Statistics', 'SQL'],
        'Machine Learning Engineer': ['TensorFlow', 'PyTorch', 'MLOps', 'Python', 'Deep Learning'],
        'DevOps Engineer': ['Docker', 'Kubernetes', 'CI/CD', 'AWS', 'Linux'],
    };

    const targetSkills = roleSkillMap[targetRole] || roleSkillMap['Software Engineer'];
    const lowerSkills = skillList.map(s => s.toLowerCase());
    const gaps = targetSkills.filter(s => !lowerSkills.some(ls => ls.includes(s.toLowerCase())));

    return {
        role_title: targetRole,
        career_goal: `Become a proficient ${targetRole} by building strong fundamentals and gaining practical project experience.`,
        system_match: Math.min(95, Math.max(20, Math.round(score * 0.85))),
        skill_gaps: gaps.length > 0 ? gaps : ['Advanced Problem Solving', 'System Design'],
        learning_plan_3_months: [
            `Week 1-2: Master fundamentals of ${gaps[0] || 'core programming concepts'}`,
            `Week 3-4: Build a mini-project using ${gaps[1] || 'relevant technologies'}`,
            `Month 2: Complete an online course on ${targetRole} essentials`,
            `Month 3: Contribute to open-source projects and build portfolio`
        ],
        learning_plan_6_months: [
            `Month 4: Build a production-grade project demonstrating ${targetRole} skills`,
            `Month 5: Practice mock interviews and coding challenges daily`,
            `Month 6: Apply to companies and refine resume based on feedback`
        ],
        project_suggestions: [
            { title: `${targetRole} Portfolio Project`, description: `Build a complete project showcasing your ${targetRole} skills.` },
            { title: 'Open Source Contribution', description: 'Contribute to popular open source repositories.' }
        ],
        certifications: [
            { name: `${targetRole} Professional Certificate`, provider: 'Coursera/Udemy', priority: 'high' }
        ],
        job_preparation_strategy: `Focus on strengthening ${gaps.slice(0, 2).join(' and ') || 'your core skills'}. Practice on LeetCode/HackerRank daily and prepare for behavioral interviews using the STAR method.`
    };
}

/**
 * Generates roadmaps for multiple roles.
 * Ranked by priority (suitability).
 */
async function generateCareerRoadmap(inputData) {
    let { skills, ats_score, placement_probability, roles } = inputData;

    // Handle legacy single predicted_role if present
    if (inputData.predicted_role && (!roles || roles.length === 0)) {
        roles = [inputData.predicted_role];
    }

    if (!roles || !Array.isArray(roles) || roles.length === 0) {
        roles = ['Software Engineer'];
    }

    const results = [];

    // Process each role
    // We do them sequentially to avoid overwhelming the API, or we could do Promise.all
    // For reliability and better tailoring, 3-4 roles is ideal.
    const uniqueRoles = [...new Set(roles)].slice(0, 5);

    for (const role of uniqueRoles) {
        let roadmap;
        if (!geminiModel) {
            roadmap = generateFallbackRoadmap({ skills, ats_score, placement_probability, role });
        } else {
            try {
                const prompt = buildPrompt({ skills, ats_score, placement_probability, role });
                const result = await geminiModel.generateContent(prompt);
                const rawText = result.response.text();
                roadmap = parseRoadmapJSON(rawText);

                if (!roadmap) {
                    roadmap = generateFallbackRoadmap({ skills, ats_score, placement_probability, role });
                }
            } catch (err) {
                console.error(`[RoadmapService] Gemini error for role ${role}:`, err.message);
                roadmap = generateFallbackRoadmap({ skills, ats_score, placement_probability, role });
            }
        }
        results.push(roadmap);
    }

    // Rank roles by system_match (highest first)
    // The user wants priority wise based on ATS and Placement scores.
    // Geminis system_match usually incorporates this if the prompt is good.
    results.sort((a, b) => b.system_match - a.system_match);

    return {
        success: true,
        source: geminiModel ? 'gemini' : 'fallback',
        roadmaps: results
    };
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------
module.exports = { generateCareerRoadmap };


// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------
module.exports = { generateCareerRoadmap };
