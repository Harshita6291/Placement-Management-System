const mongoose = require('mongoose');

module.exports = function (app, Student) {
    // Faculty: Reports Live Data Summary
    app.get('/api/faculty/reports-data', async (req, res) => {
        try {
            const students = await Student.find({}).lean();
            if (students.length === 0) {
                return res.json({
                    chartData: [
                        { name: 'High', value: 0, color: '#10b981' },
                        { name: 'Medium', value: 0, color: '#f59e0b' },
                        { name: 'Low', value: 0, color: '#ef4444' }
                    ]
                });
            }

            let high = 0, medium = 0, low = 0;
            students.forEach(s => {
                const prob = (s.ats_metrics && s.ats_metrics.placement_probability) || 0;
                if (prob >= 75) high++;
                else if (prob >= 50) medium++;
                else low++;
            });

            const total = students.length;
            const chartData = [
                { name: 'High', value: Math.round((high / total) * 100), color: '#10b981' },
                { name: 'Medium', value: Math.round((medium / total) * 100), color: '#f59e0b' },
                { name: 'Low', value: Math.round((low / total) * 100), color: '#ef4444' }
            ];

            return res.json({ chartData });
        } catch (err) {
            console.error('faculty reports-data error:', err);
            return res.status(500).json({ message: 'Failed to fetch report summary' });
        }
    });

    // Faculty: Generate and Download High-Fidelity Reports
    app.get('/api/faculty/download-report/:id', async (req, res) => {
        try {
            const { id } = req.params;
            const { format = 'csv', email } = req.query;
            const query = email ? { email } : {};
            const students = await Student.find(query).lean();
            let csvContent = "";
            let fileName = `Report_${id}_${new Date().toISOString().split('T')[0]}.${format}`;

            switch (id) {
                case "academic-strategic-plan":
                    fileName = `Academic_Strategic_Plan_2025_26.${format}`;
                    csvContent = "\uFEFFStudent Name,Email,Course,Branch,Skills Mastery (%),Skill Gaps,Academic Plan Recommendation\n";
                    students.forEach(s => {
                        const score = s.ats_metrics?.total_score || 0;
                        const gaps = Object.values(s.resume_gaps || {}).flat().slice(0, 3).join(" | ") || "None Identified";
                        const rec = score > 80 ? "Advanced Projects & Industry Certs" : score > 50 ? "Full Stack Intensive & Communication" : "Core Fundamentals & Technical Basics";
                        csvContent += `"${s.name || 'N/A'}","${s.email}","${s.course || 'N/A'}","${s.branch || 'N/A'}",${score},"${gaps}","${rec}"\n`;
                    });
                    break;

                case "market-alignment":
                    fileName = `Market_Alignment_Index_2025_26.${format}`;
                    csvContent = "\uFEFFStudent Name,Email,Top Skills,Market Alignment Score,Target Job Roles,Resonance Level\n";
                    students.forEach(s => {
                        const score = s.ats_metrics?.total_score || 0;
                        const skills = (s.skills || "").split(',').slice(0, 5).join(" | ");
                        const roles = (s.suggested_roles || []).slice(0, 3).join(" | ");
                        const level = score > 75 ? "High" : score > 40 ? "Moderate" : "Low";
                        csvContent += `"${s.name || 'N/A'}","${s.email}","${skills}",${score},"${roles}","${level}"\n`;
                    });
                    break;

                case "employment-potential":
                    fileName = `Employment_Potential_Audit_2025_26.${format}`;
                    csvContent = "\uFEFFStudent Name,Email,Placement Probability (%),ATS Score,Professional Experience,Potential Rating\n";
                    students.forEach(s => {
                        const prob = Math.round(s.ats_metrics?.placement_probability || 0);
                        const ats = s.ats_metrics?.total_score || 0;
                        const exp = (s.resume_experience || []).length;
                        const rating = prob > 80 ? "Premium" : prob > 50 ? "Standard" : "Needs Training";
                        csvContent += `"${s.name || 'N/A'}","${s.email}",${prob},${ats},${exp},"${rating}"\n`;
                    });
                    break;

                case "departmental-roi":
                    fileName = `Departmental_ROI_Analysis_2025_26.${format}`;
                    const depts = {};
                    students.forEach(s => {
                        const d = s.branch || s.department || s.course || 'General';
                        if (!depts[d]) depts[d] = { total: 0, count: 0, high: 0 };
                        depts[d].total += (s.ats_metrics?.total_score || 0);
                        depts[d].count++;
                        if ((s.ats_metrics?.placement_probability || 0) >= 75) depts[d].high++;
                    });
                    csvContent = "\uFEFFDepartment/Branch,Average ATS Score,Placement Ready Students,Total Students,ROI Performance\n";
                    Object.entries(depts).forEach(([name, data]) => {
                        const avg = Math.round(data.total / data.count);
                        const perf = avg > 70 ? "Exceptional" : avg > 50 ? "Improving" : "Critical";
                        csvContent += `"${name}",${avg},${data.high},${data.count},"${perf}"\n`;
                    });
                    break;

                default:
                    return res.status(404).json({ message: "Invalid report type" });
            }

            let contentType = 'text/csv; charset=utf-8';
            if (format === 'pdf' || format === 'doc') {
                contentType = 'text/csv; charset=utf-8';
            }
            if (format === 'excel' || format === 'xlsx' || format === 'csv') {
                contentType = 'text/csv; charset=utf-8';
            }

            res.setHeader('Content-Type', contentType);
            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
            return res.status(200).send(csvContent);
        } catch (err) {
            console.error('faculty download-report error:', err);
            return res.status(500).json({ message: 'Failed to generate report' });
        }
    });
};
