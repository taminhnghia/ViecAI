import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '12mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const AI_MODEL = 'gemini-4-hydrogen';

function sendAiError(res: express.Response, err: unknown, fallbackMsg: string) {
  const message = err instanceof Error ? err.message : String(err);
  console.error('[ViecAI Server Error]:', message);
  const status =
    message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
      ? 429
      : message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY')
        ? 403
        : 500;
  res.status(status).json({ error: `${fallbackMsg}: ${message}` });
}

// 1. AI Resume Screening & Job Matching
app.post('/api/ai/match-candidate', async (req, res) => {
  try {
    const { candidateProfile, job } = req.body ?? {};
    if (!candidateProfile || !job) {
      return res.status(400).json({ error: 'Thiếu dữ liệu hồ sơ ứng viên hoặc tin tuyển dụng.' });
    }

    const prompt = `Bạn là chuyên gia nhân sự và hệ thống lọc hồ sơ AI tại Việt Nam.
Hãy phân tích mức độ phù hợp giữa ứng viên và vị trí tuyển dụng sau bằng tiếng Việt tự nhiên, súc tích, chính xác:

TIN TUYỂN DỤNG:
- Tiêu đề: ${String(job.title || '').slice(0, 180)}
- Công ty: ${String(job.companyName || '').slice(0, 150)}
- Cấp bậc: ${String(job.level || '').slice(0, 60)}
- Địa điểm: ${String(job.location || '').slice(0, 100)}
- Kỹ năng yêu cầu: ${Array.isArray(job.skills) ? job.skills.slice(0, 15).join(', ') : ''}
- Mô tả: ${String(job.description || '').slice(0, 1500)}

HỒ SƠ ỨNG VIÊN:
- Chức danh / Tiêu đề: ${String(candidateProfile.roleTitle || candidateProfile.headline || '').slice(0, 180)}
- Kinh nghiệm: ${String(candidateProfile.experienceYears ?? 0)} năm
- Kỹ năng: ${Array.isArray(candidateProfile.skills) ? candidateProfile.skills.slice(0, 20).join(', ') : ''}
- Tóm tắt hồ sơ: ${String(candidateProfile.summary || '').slice(0, 1500)}

Đánh giá điểm tương thích từ 0 đến 100, nêu rõ điểm mạnh phù hợp, kỹ năng còn thiếu và lời khuyên ngắn gọn để tăng tỷ lệ trúng tuyển.`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            score: { type: 'integer', description: 'Điểm tương thích từ 0 đến 100' },
            verdict: { type: 'string', description: 'Đánh giá ngắn gọn 1 câu' },
            reasons: {
              type: 'array',
              items: { type: 'string' },
              description: '3 đến 4 lý do phù hợp nổi bật',
            },
            missingSkills: {
              type: 'array',
              items: { type: 'string' },
              description: 'Danh sách kỹ năng cần bổ sung (tối đa 4)',
            },
            advice: { type: 'string', description: 'Lời khuyên cải thiện hồ sơ cho vị trí này' },
          },
          required: ['score', 'verdict', 'reasons', 'missingSkills', 'advice'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể phân tích tương thích hồ sơ AI');
  }
});

// 2. AI Job Recommendations based on Candidate Profile
app.post('/api/ai/recommend-jobs', async (req, res) => {
  try {
    const { profile, jobs } = req.body ?? {};
    if (!profile || !Array.isArray(jobs) || jobs.length === 0) {
      return res.status(400).json({ error: 'Thiếu dữ liệu hồ sơ hoặc danh sách việc làm.' });
    }

    const compactJobs = jobs.slice(0, 12).map((j: any) => ({
      id: String(j.id || ''),
      title: String(j.title || '').slice(0, 120),
      companyName: String(j.companyName || '').slice(0, 80),
      location: String(j.location || '').slice(0, 60),
      level: String(j.level || '').slice(0, 40),
      salaryLabel: String(j.salaryLabel || '').slice(0, 50),
      skills: Array.isArray(j.skills) ? j.skills.slice(0, 8) : [],
    }));

    const prompt = `Dựa trên hồ sơ ứng viên dưới đây, hãy chấm điểm mức độ phù hợp (0-100) và viết lý do gợi ý ngắn gọn bằng tiếng Việt cho tối đa 5 công việc phù hợp nhất.

Hồ sơ ứng viên:
- Chức danh mong muốn: ${String(profile.headline || 'Ứng viên tìm việc').slice(0, 150)}
- Kỹ năng: ${Array.isArray(profile.skills) ? profile.skills.slice(0, 20).join(', ') : 'Chưa cập nhật'}
- Khu vực ưu tiên: ${String(profile.location || 'Toàn quốc').slice(0, 80)}
- Kinh nghiệm: ${String(profile.experienceYears ?? 1)} năm
- Mức lương mong muốn: ${String(profile.desiredSalary || 'Thỏa thuận').slice(0, 60)}

Danh sách việc làm:
${JSON.stringify(compactJobs)}`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  jobId: { type: 'string' },
                  matchScore: { type: 'integer' },
                  reason: { type: 'string' },
                },
                required: ['jobId', 'matchScore', 'reason'],
              },
            },
          },
          required: ['recommendations'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{"recommendations":[]}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể gợi ý việc làm AI');
  }
});

// 3. AI Smart CV Enhancer & ATS Scorer
app.post('/api/ai/enhance-cv', async (req, res) => {
  try {
    const { cv, targetRole } = req.body ?? {};
    if (!cv) {
      return res.status(400).json({ error: 'Thiếu dữ liệu CV.' });
    }

    const prompt = `Bạn là chuyên gia tối ưu hóa CV chuẩn ATS hàng đầu tại Việt Nam.
Hãy nâng cấp CV sau cho vị trí mục tiêu "${String(targetRole || cv.roleTitle || 'Chuyên viên').slice(0, 120)}".
Viết lại phần tóm tắt bản thân (summary) thật ấn tượng theo hướng định lượng thành tựu, tối ưu hóa mô tả kinh nghiệm (dùng động từ mạnh + số liệu cụ thể), đề xuất thêm từ khóa kỹ năng chuẩn ATS và chấm điểm ATS (0-100). Trả lời hoàn toàn bằng tiếng Việt chuyên nghiệp.

CV hiện tại:
${JSON.stringify({
  fullName: cv.fullName,
  roleTitle: cv.roleTitle,
  summary: cv.summary,
  skills: cv.skills,
  experiences: cv.experiences,
}).slice(0, 4000)}`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            improvedSummary: { type: 'string' },
            suggestedSkills: { type: 'array', items: { type: 'string' } },
            improvedExperiences: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  company: { type: 'string' },
                  role: { type: 'string' },
                  period: { type: 'string' },
                  highlights: { type: 'string' },
                },
                required: ['company', 'role', 'period', 'highlights'],
              },
            },
            atsScore: { type: 'integer' },
            feedback: { type: 'string' },
          },
          required: ['improvedSummary', 'suggestedSkills', 'improvedExperiences', 'atsScore', 'feedback'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tối ưu CV bằng AI');
  }
});

// 4. 24/7 AI Career Advisor Chatbot
app.post('/api/ai/career-chat', async (req, res) => {
  try {
    const { messages, userContext } = req.body ?? {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Tin nhắn không hợp lệ.' });
    }

    const transcript = messages
      .slice(-10)
      .map((m: any) => `${m.role === 'user' ? 'Người dùng' : 'Cố vấn ViecAi.asia'}: ${String(m.text || '').slice(0, 1200)}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      system_instruction: `Bạn là Cố vấn Nghề nghiệp 24/7 của nền tảng tuyển dụng ViecAi.asia tại Việt Nam.
Tư vấn tận tâm, thực tế về: định hướng nghề nghiệp, đàm phán lương theo mặt bằng thị trường Việt Nam (Triệu VNĐ), chuẩn bị phỏng vấn, viết CV chuẩn ATS, chuyển ngành và kỹ năng phát triển sự nghiệp.
Trả lời bằng tiếng Việt rõ ràng, ngắn gọn, có cấu trúc gạch đầu dòng dễ đọc.
Ngữ cảnh người dùng: ${String(userContext || 'Ứng viên đang tìm việc tại Việt Nam').slice(0, 400)}`,
      input: transcript,
      store: false,
      generation_config: { thinking_level: 'low' },
    });

    res.json({ reply: interaction.output_text || 'Xin lỗi, tôi chưa thể phản hồi ngay lúc này.' });
  } catch (err) {
    sendAiError(res, err, 'Lỗi kết nối cố vấn nghề nghiệp AI');
  }
});

// 5. AI Mock Video Interview Evaluation & Question Generation
app.post('/api/ai/evaluate-interview', async (req, res) => {
  try {
    const { role, question, answerTranscript, durationSeconds } = req.body ?? {};
    if (!role || !question || !answerTranscript) {
      return res.status(400).json({ error: 'Thiếu nội dung câu trả lời phỏng vấn.' });
    }

    const prompt = `Bạn là Giám đốc Tuyển dụng (Hiring Manager) tại một tập đoàn công nghệ hàng đầu Việt Nam.
Hãy đánh giá câu trả lời phỏng vấn thử qua video của ứng viên cho vị trí "${String(role).slice(0, 120)}".

Câu hỏi phỏng vấn: "${String(question).slice(0, 400)}"
Thời lượng trả lời: ${Number(durationSeconds || 45)} giây
Nội dung câu trả lời của ứng viên:
"${String(answerTranscript).slice(0, 2500)}"

Chấm điểm từ 0 đến 100 theo mô hình STAR (Situation - Task - Action - Result), đánh giá độ tự tin/mạch lạc, nêu điểm mạnh, điểm cần cải thiện và gợi ý câu trả lời mẫu ngắn gọn bằng tiếng Việt.`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            score: { type: 'integer' },
            levelBadge: { type: 'string' },
            summaryFeedback: { type: 'string' },
            strengths: { type: 'array', items: { type: 'string' } },
            improvements: { type: 'array', items: { type: 'string' } },
            sampleBetterAnswer: { type: 'string' },
          },
          required: ['score', 'levelBadge', 'summaryFeedback', 'strengths', 'improvements', 'sampleBetterAnswer'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể chấm điểm phỏng vấn AI');
  }
});

// 6. AI Job Description Generator for Employers
app.post('/api/ai/generate-jd', async (req, res) => {
  try {
    const { title, companyName, level, salaryLabel, location } = req.body ?? {};
    if (!title) {
      return res.status(400).json({ error: 'Vui lòng nhập chức danh tuyển dụng.' });
    }

    const prompt = `Hãy viết tin tuyển dụng (JD) chuyên nghiệp, thu hút ứng viên giỏi tại Việt Nam cho vị trí:
- Chức danh: ${String(title).slice(0, 150)}
- Doanh nghiệp: ${String(companyName || 'Doanh nghiệp công nghệ').slice(0, 120)}
- Cấp bậc: ${String(level || 'Middle/Senior').slice(0, 60)}
- Mức lương: ${String(salaryLabel || 'Cạnh tranh').slice(0, 80)}
- Địa điểm: ${String(location || 'TP. Hồ Chí Minh').slice(0, 80)}

Trả về JSON gồm mô tả công việc (description), danh sách yêu cầu (requirements, 4-5 ý), phúc lợi nổi bật (benefits, 4-5 ý), và bộ kỹ năng chính (skills, 5-7 từ khóa).`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            description: { type: 'string' },
            requirements: { type: 'array', items: { type: 'string' } },
            benefits: { type: 'array', items: { type: 'string' } },
            skills: { type: 'array', items: { type: 'string' } },
          },
          required: ['description', 'requirements', 'benefits', 'skills'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tạo nội dung JD bằng AI');
  }
});

// 7. AI CV Parser (PDF / Image / Raw Text -> Structured ATS CV)
app.post('/api/ai/parse-cv', async (req, res) => {
  try {
    const { base64Data, fileBase64, mimeType, rawText } = req.body ?? {};
    const encodedData = base64Data || fileBase64;
    if (!encodedData && !rawText) {
      return res.status(400).json({ error: 'Vui lòng tải lên tệp CV (PDF/Ảnh/TXT) hoặc dán nội dung CV.' });
    }

    const instructionText = `Bạn là hệ thống AI CV Parser chuẩn ATS. Hãy trích xuất đầy đủ thông tin từ CV sau thành JSON tiếng Việt sạch, mạch lạc, không bịa đặt dữ liệu, đồng thời chấm điểm ATS ban đầu (0-100) và đưa nhận xét ngắn gọn.`;

    const inputBlocks: any[] = [];
    if (encodedData && mimeType) {
      if (mimeType.startsWith('image/')) {
        inputBlocks.push({ type: 'image', mime_type: mimeType, data: String(encodedData) });
      } else {
        inputBlocks.push({ type: 'document', mime_type: mimeType, data: String(encodedData) });
      }
      inputBlocks.push({ type: 'text', text: instructionText });
    } else {
      inputBlocks.push({
        type: 'text',
        text: `${instructionText}\n\nNỘI DUNG CV:\n${String(rawText).slice(0, 8000)}`,
      });
    }

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: inputBlocks,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            fullName: { type: 'string' },
            roleTitle: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            location: { type: 'string' },
            summary: { type: 'string' },
            skills: { type: 'array', items: { type: 'string' } },
            experiences: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  company: { type: 'string' },
                  role: { type: 'string' },
                  period: { type: 'string' },
                  highlights: { type: 'string' },
                },
                required: ['company', 'role', 'period', 'highlights'],
              },
            },
            education: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  school: { type: 'string' },
                  degree: { type: 'string' },
                  period: { type: 'string' },
                },
                required: ['school', 'degree', 'period'],
              },
            },
            projects: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  role: { type: 'string' },
                  impact: { type: 'string' },
                },
                required: ['name', 'role', 'impact'],
              },
            },
            atsScore: { type: 'integer' },
            aiFeedback: { type: 'string' },
          },
          required: ['fullName', 'roleTitle', 'summary', 'skills', 'experiences', 'atsScore', 'aiFeedback'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể bóc tách dữ liệu CV bằng AI');
  }
});

// 8. AI Salary Offer Negotiation Coach
app.post('/api/ai/negotiate-salary', async (req, res) => {
  try {
    const { role, experienceYears, city, currentGross, offeredGross, skills } = req.body ?? {};
    const prompt = `Bạn là chuyên gia đàm phán thu nhập và phúc lợi cấp cao tại thị trường lao động Việt Nam.
Phân tích và xây dựng chiến lược đàm phán lương bằng tiếng Việt cho ứng viên:
- Vị trí: "${String(role || 'Chuyên gia công nghệ').slice(0, 120)}" (${Number(experienceYears || 3)} năm kinh nghiệm)
- Khu vực: ${String(city || 'TP. Hồ Chí Minh / Hà Nội').slice(0, 80)}
- Lương Gross hiện tại: ${Number(currentGross || 0)} triệu VNĐ/tháng
- Mức Offer đang nhận: ${Number(offeredGross || 0)} triệu VNĐ/tháng
- Kỹ năng nổi bật: ${String(skills || 'Không cung cấp').slice(0, 400)}

Trả về JSON gồm:
- marketAssessment: đánh giá ngắn gọn mức Offer so với mặt bằng thị trường VN
- recommendedAskGross: mức lương Gross hợp lý nên đề xuất (VD: "54 - 58 triệu VNĐ/tháng")
- negotiationScript: 1 mẫu tin nhắn/email phản hồi HR lịch sự, chuyên nghiệp, thuyết phục
- tactics: 3 chiến thuật thương lượng thực tế (lương cứng, thưởng ký hợp đồng, review sớm 6 tháng, ESOP/Hybrid).`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            marketAssessment: { type: 'string' },
            recommendedAskGross: { type: 'string' },
            negotiationScript: { type: 'string' },
            tactics: { type: 'array', items: { type: 'string' } },
          },
          required: ['marketAssessment', 'recommendedAskGross', 'negotiationScript', 'tactics'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tạo kịch bản đàm phán lương AI');
  }
});

// 9. AI Skill Gap & Career Roadmap Generator
app.post('/api/ai/career-roadmap', async (req, res) => {
  try {
    const { currentRole, targetRole, currentSkills, experienceYears } = req.body ?? {};
    const prompt = `Bạn là Giám đốc phát triển năng lực nghề nghiệp tại Việt Nam.
Hãy phân tích lỗ hổng kỹ năng (Skill Gap) và lập lộ trình phát triển sự nghiệp thực chiến cho ứng viên:
- Vị trí hiện tại: ${String(currentRole || 'Middle Developer').slice(0, 120)} (${Number(experienceYears || 2)} năm kinh nghiệm)
- Mục tiêu: ${String(targetRole || 'Senior Engineer').slice(0, 120)}
- Kỹ năng hiện có: ${Array.isArray(currentSkills) ? currentSkills.slice(0, 20).join(', ') : String(currentSkills || '')}

Trả về JSON tiếng Việt gồm:
- readinessScore: điểm độ sẵn sàng hiện tại (0-100)
- estimatedMonths: số tháng dự kiến để đạt mục tiêu (số nguyên từ 3 đến 18)
- salaryUpside: khoảng thu nhập tiềm năng khi đạt vị trí mục tiêu (VD: "55 - 80 triệu VNĐ/tháng")
- missingSkills: danh sách 4-6 kỹ năng trọng yếu còn thiếu
- phases: 3 giai đoạn hành động cụ thể, mỗi giai đoạn có title, duration (VD: "Tháng 1 - 2"), focus (trọng tâm học & thực hành), deliverable (sản phẩm/dự án thực tế để ghi vào CV).`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            readinessScore: { type: 'integer' },
            estimatedMonths: { type: 'integer' },
            salaryUpside: { type: 'string' },
            missingSkills: { type: 'array', items: { type: 'string' } },
            phases: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  duration: { type: 'string' },
                  focus: { type: 'string' },
                  deliverable: { type: 'string' },
                },
                required: ['title', 'duration', 'focus', 'deliverable'],
              },
            },
          },
          required: ['readinessScore', 'estimatedMonths', 'salaryUpside', 'missingSkills', 'phases'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể lập lộ trình sự nghiệp AI');
  }
});

// 10. AI Headhunt Talent Pool Search
app.post('/api/ai/headhunt-search', async (req, res) => {
  try {
    const queryText = req.body?.query || req.body?.queryText;
    const talentList = req.body?.talents || req.body?.candidates;
    if (!queryText || !Array.isArray(talentList)) {
      return res.status(400).json({ error: 'Thiếu yêu cầu tìm kiếm ứng viên.' });
    }

    const prompt = `Bạn là Headhunter AI chuyên săn nhân sự cấp cao tại Việt Nam.
Dựa trên yêu cầu tuyển dụng: "${String(queryText).slice(0, 500)}"
Hãy đưa ra 1 câu nhận định tổng quan (summary) và chấm điểm (0-100) kèm lý do ngắn gọn bằng tiếng Việt cho từng ứng viên trong danh sách dưới đây (sắp xếp từ cao đến thấp, dùng đúng "id" làm "talentId"):
${JSON.stringify(talentList.slice(0, 12))}`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            matches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  talentId: { type: 'string' },
                  matchScore: { type: 'integer' },
                  reason: { type: 'string' },
                },
                required: ['talentId', 'matchScore', 'reason'],
              },
            },
          },
          required: ['summary', 'matches'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{"summary":"","matches":[]}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tìm kiếm ứng viên Headhunt AI');
  }
});

// 11. AI 1-Click JD-to-CV Tailoring & ATS Keyword Scanner
app.post('/api/ai/tailor-cv', async (req, res) => {
  try {
    const { cv, job } = req.body ?? {};
    if (!job) {
      return res.status(400).json({ error: 'Thiếu dữ liệu tin tuyển dụng để tối ưu CV.' });
    }

    const prompt = `Bạn là chuyên gia tối ưu CV vượt qua hệ thống ATS hàng đầu tại Việt Nam.
Hãy đối chiếu hồ sơ ứng viên dưới đây với tin tuyển dụng mục tiêu và đề xuất bản may đo CV + thư ứng tuyển + tin nhắn mở đầu gửi HR bằng tiếng Việt chuyên nghiệp, sắc bén:

TIN TUYỂN DỤNG MỤC TIÊU:
- Chức danh: ${String(job.title || '').slice(0, 180)}
- Công ty: ${String(job.companyName || '').slice(0, 150)}
- Cấp bậc: ${String(job.level || '').slice(0, 60)}
- Kỹ năng yêu cầu: ${Array.isArray(job.skills) ? job.skills.slice(0, 15).join(', ') : ''}
- Yêu cầu chính: ${Array.isArray(job.requirements) ? job.requirements.slice(0, 8).join(' | ') : ''}
- Mô tả: ${String(job.description || '').slice(0, 1500)}

HỒ SƠ / CV HIỆN TẠI CỦA ỨNG VIÊN:
- Họ tên: ${String(cv?.fullName || 'Ứng viên').slice(0, 100)}
- Chức danh: ${String(cv?.roleTitle || '').slice(0, 150)}
- Tóm tắt: ${String(cv?.summary || '').slice(0, 1200)}
- Kỹ năng hiện có: ${Array.isArray(cv?.skills) ? cv.skills.slice(0, 20).join(', ') : ''}

Trả về JSON gồm: điểm ATS hiện tại (0-100), các từ khóa quan trọng trong JD còn thiếu trong CV, đoạn tóm tắt mục tiêu nghề nghiệp đã được viết lại khớp JD, 3 gạch đầu dòng kinh nghiệm định lượng (Action + Metric) gợi ý đưa vào CV, 1 bức thư ứng tuyển ngắn gọn thuyết phục (120-180 chữ) và 1 tin nhắn mở đầu thân thiện chuyên nghiệp để gửi trực tiếp cho HR.`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            atsScore: { type: 'integer' },
            missingKeywords: { type: 'array', items: { type: 'string' } },
            tailoredSummary: { type: 'string' },
            bulletSuggestions: { type: 'array', items: { type: 'string' } },
            coverLetter: { type: 'string' },
            hrIntroMessage: { type: 'string' },
          },
          required: [
            'atsScore',
            'missingKeywords',
            'tailoredSummary',
            'bulletSuggestions',
            'coverLetter',
            'hrIntroMessage',
          ],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tối ưu CV theo JD bằng AI');
  }
});

// 12. AI Vietnam Labor Contract & Offer Letter Auditor
app.post('/api/ai/review-contract', async (req, res) => {
  try {
    const { contractText, role, grossSalaryM } = req.body ?? {};
    if (!contractText || String(contractText).trim().length < 20) {
      return res.status(400).json({ error: 'Vui lòng dán nội dung hợp đồng hoặc Offer Letter (tối thiểu 20 ký tự).' });
    }

    const prompt = `Bạn là chuyên gia pháp lý lao động tại Việt Nam, am hiểu sâu sắc Bộ luật Lao động 2019 (Luật số 45/2019/QH14) và Luật BHXH.
Hãy rà soát nội dung Hợp đồng thử việc / Hợp đồng lao động / Offer Letter dưới đây cho vị trí "${String(role || 'Nhân sự').slice(0, 120)}" (mức lương tham khảo ${Number(grossSalaryM) || 30} triệu VNĐ):

"""
${String(contractText).slice(0, 5000)}
"""

Kiểm tra các điểm quan trọng: lương thử việc (>= 85% lương chính thức, tối đa 60 ngày với trình độ đại học), mức đóng BHXH trên lương cơ bản, điều khoản phạt nghỉ việc/bồi thường trái luật, điều khoản không cạnh tranh (NDA/NCA) quá rộng, thời giờ làm việc & lương OT, ngày phép năm (>= 12 ngày), và tính minh bạch thưởng.
Trả về JSON tiếng Việt rõ ràng, khách quan (lưu ý tính chất tham khảo).`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            safetyScore: { type: 'integer', description: 'Điểm an toàn pháp lý từ 0 đến 100' },
            overallVerdict: { type: 'string', description: 'Nhận định tổng quan 1-2 câu' },
            redFlags: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  clause: { type: 'string' },
                  risk: { type: 'string' },
                  lawReference: { type: 'string' },
                  suggestion: { type: 'string' },
                },
                required: ['clause', 'risk', 'lawReference', 'suggestion'],
              },
            },
            positivePoints: { type: 'array', items: { type: 'string' } },
            negotiationChecklist: { type: 'array', items: { type: 'string' } },
          },
          required: ['safetyScore', 'overallVerdict', 'redFlags', 'positivePoints', 'negotiationChecklist'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể rà soát hợp đồng lao động bằng AI');
  }
});

// 13. AI Company-Specific Interview Roleplay Question Generator
app.post('/api/ai/company-interview-coach', async (req, res) => {
  try {
    const { companyName, jobTitle, jobSkills, candidateSummary, candidateSkills } = req.body ?? {};
    if (!jobTitle) {
      return res.status(400).json({ error: 'Thiếu thông tin vị trí tuyển dụng để tạo kịch bản phỏng vấn.' });
    }

    const prompt = `Bạn là Hiring Manager trực tiếp tuyển vị trí "${String(jobTitle).slice(0, 160)}" tại doanh nghiệp "${String(companyName || 'Doanh nghiệp Việt Nam').slice(0, 140)}".
Kỹ năng JD yêu cầu: ${Array.isArray(jobSkills) ? jobSkills.slice(0, 12).join(', ') : ''}.
Hồ sơ ứng viên: ${String(candidateSummary || 'Ứng viên có kinh nghiệm thực chiến').slice(0, 800)}.
Kỹ năng ứng viên: ${Array.isArray(candidateSkills) ? candidateSkills.slice(0, 12).join(', ') : ''}.

Hãy tạo 1 chân dung người phỏng vấn thực tế (interviewerPersona), lời chào mở màn ngắn gọn (openingRemark), và đúng 3 câu hỏi phỏng vấn sắc bén theo đúng công ty/vị trí (xoáy vào tình huống thực tế và điểm yếu/khoảng trống kỹ năng giữa CV và JD), kèm gợi ý trả lời theo mô hình STAR.`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            interviewerPersona: { type: 'string' },
            openingRemark: { type: 'string' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  focusArea: { type: 'string' },
                  weakSpotTarget: { type: 'string' },
                  hint: { type: 'string' },
                },
                required: ['question', 'focusArea', 'weakSpotTarget', 'hint'],
              },
            },
          },
          required: ['interviewerPersona', 'openingRemark', 'questions'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tạo bộ câu hỏi phỏng vấn theo công ty');
  }
});

// 14. AI HR Copilot — Explainable Candidate Screening & Polite Rejection Draft
app.post('/api/ai/hr-copilot-screen', async (req, res) => {
  try {
    const { application, job } = req.body ?? {};
    if (!application) {
      return res.status(400).json({ error: 'Thiếu dữ liệu hồ sơ ứng viên.' });
    }

    const prompt = `Bạn là trợ lý tuyển dụng cao cấp HR Copilot tại Việt Nam.
Hãy phân tích hồ sơ ứng viên sau một cách minh bạch, giải thích rõ lý do cho Hội đồng tuyển dụng:
- Ứng viên: ${String(application.candidateName || '').slice(0, 120)}
- Vị trí ứng tuyển: ${String(application.jobTitle || job?.title || '').slice(0, 160)}
- Doanh nghiệp: ${String(application.companyName || '').slice(0, 140)}
- Tóm tắt CV: ${String(application.cvSummary || '').slice(0, 1200)}
- Kỹ năng ứng viên: ${Array.isArray(application.candidateSkills) ? application.candidateSkills.join(', ') : ''}
- Thư ứng tuyển: ${String(application.coverLetter || '').slice(0, 1000)}
- Điểm AI ban đầu: ${Number(application.aiMatchScore) || 75}%

Trả về JSON tiếng Việt gồm:
- recommendation: "Ưu tiên phỏng vấn" | "Cân nhắc thêm" | "Chưa phù hợp hiện tại"
- score: điểm đánh giá tổng hợp 0-100
- strengths: đúng 3 điểm mạnh nổi bật nhất
- risks: 2 rủi ro hoặc khoảng trống cần kiểm chứng kỹ khi phỏng vấn
- customInterviewQuestions: đúng 5 câu hỏi phỏng vấn riêng cho ứng viên này
- politeRejectionDraft: mẫu tin nhắn từ chối cực kỳ lịch sự, có góp ý tích cực giúp giữ gìn thương hiệu tuyển dụng (Employer Branding).`;

    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendation: { type: 'string' },
            score: { type: 'integer' },
            strengths: { type: 'array', items: { type: 'string' } },
            risks: { type: 'array', items: { type: 'string' } },
            customInterviewQuestions: { type: 'array', items: { type: 'string' } },
            politeRejectionDraft: { type: 'string' },
          },
          required: [
            'recommendation',
            'score',
            'strengths',
            'risks',
            'customInterviewQuestions',
            'politeRejectionDraft',
          ],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể chạy HR Copilot phân tích ứng viên');
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ViecAI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
