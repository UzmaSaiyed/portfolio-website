/* All site content lives here, taken from Uzma's resume. Edit text in this file. */
window.SITE = {
  email: 'uzmasaiyed2005@gmail.com',
  linkedin: 'https://www.linkedin.com/in/uzma-saiyed-903434262',
  github: 'https://github.com/UzmaSaiyed',

  projects: [
    {
      id: 'code-repair-agent',
      name: 'Code Repair Agent',
      short: 'Code Repair',
      accent: 'blue',
      date: 'July 2026',
      kind: 'LangGraph agent',
      status: 'Deployed on AWS EC2',
      github: 'https://github.com/UzmaSaiyed/code-repair-agent',
      summary:
        'A LangGraph agent that repairs failing Python tests. Gemini proposes the patch, a network-isolated Docker sandbox runs the tests, and a human approves before anything changes.',
      headline: ['Failing tests in.', 'Reviewed patch out.'],
      stats: [
        { value: 83, suffix: '%', label: 'of seeded-bug repos fixed', note: '25 of 30, 3-run average' },
        { value: 4, prefix: '~', suffix: ' s', label: 'per repair', note: 'verified on hidden tests' },
        { value: 12, prefix: '~', suffix: 'x', label: 'slower with CrewAI', note: 'for no gain, so it was dropped' }
      ],
      problem:
        'A model can write a patch quickly, but a patch nobody has run is a guess. The agent had to prove each fix against tests, do it somewhere safe, and leave the final decision with a person.',
      steps: [
        { t: 'Propose', d: 'Gemini reads the failing test output and proposes a patch.' },
        { t: 'Run in a sandbox', d: 'A Docker sandbox with no network access runs the tests against the patch.' },
        { t: 'Ask a human', d: 'A person approves before anything changes in the repository.' },
        { t: 'Check on hidden tests', d: 'Each repair is verified on tests the agent never saw.' }
      ],
      decision: {
        title: 'Kept the simpler design',
        body:
          'I compared a CrewAI multi-agent variant against a rule I had registered before running it. It gave no gain at about 12x the time, so the single-agent design stayed.'
      },
      stack: ['Python', 'LangGraph', 'Gemini API', 'Docker', 'FastAPI', 'Streamlit', 'AWS EC2', 'SSM', 'IAM', 'S3'],
      screen: {
        title: 'repair-agent · run 17',
        lines: [
          ['dim', '$ pytest tests/test_cart.py'],
          ['bad', 'FAILED test_total_with_discount'],
          ['dim', '› gemini: proposing patch …'],
          ['txt', '  - total = price * qty - discount'],
          ['ok', '  + total = (price * qty) * (1 - discount)'],
          ['dim', '› sandbox: docker, network off'],
          ['ok', 'PASSED 12 of 12'],
          ['warn', '? approve patch [y/n]  y'],
          ['ok', '✓ applied in 4.1 s']
        ]
      }
    },
    {
      id: 'study-planner-mcp',
      name: 'Study Planner MCP Server',
      short: 'Study Planner MCP',
      accent: 'violet',
      date: 'November 2026',
      kind: 'MCP server',
      status: 'Checked with Claude Desktop',
      github: 'https://github.com/UzmaSaiyed/study-planner-mcp',
      summary:
        'An MCP server in Python that lets Claude look up and update my study tasks in SQLite, with safeguards so a write never happens by accident.',
      headline: ['Claude can read my tasks.', 'Writing takes a code.'],
      stats: [
        { value: 5, label: 'tools', note: 'plus 1 resource and 1 prompt' },
        { value: 9, label: 'pytest tests', note: 'run against the real server' },
        { value: 0, label: 'writes by default', note: 'the server starts read-only' }
      ],
      problem:
        'Letting a model change a database is easy to build and easy to regret. The server needed to be useful for lookups straight away while making every write deliberate.',
      steps: [
        { t: 'Read-only by default', d: 'Claude can look up study tasks; nothing can be changed until writes are switched on.' },
        { t: 'Preview the change', d: 'A write first returns a preview of exactly what would change.' },
        { t: 'Confirm with a single-use code', d: 'The change only applies with a confirmation code that works once.' },
        { t: 'Test the real server', d: '9 pytest tests run the actual server, including SQL injection attempts and code reuse.' }
      ],
      decision: {
        title: 'Tested the way it will be used',
        body:
          'Beyond the pytest suite, I checked the server with MCP Inspector and with Claude Desktop, so the tools were exercised by the same client that uses them.'
      },
      stack: ['Python', 'MCP', 'SQLite', 'pytest', 'MCP Inspector', 'Claude Desktop'],
      screen: {
        title: 'study-planner · mcp',
        lines: [
          ['dim', '› tool: list_tasks(due="this week")'],
          ['txt', '  3 tasks · NLP notes · stats quiz · lab 4'],
          ['dim', '› tool: update_task(id=2, done=true)'],
          ['warn', '  preview: "stats quiz" → done'],
          ['warn', '  confirm with code 7F3K-91'],
          ['dim', '› tool: confirm(code="7F3K-91")'],
          ['ok', '✓ 1 row updated'],
          ['dim', '› tool: confirm(code="7F3K-91")'],
          ['bad', '✗ code already used']
        ]
      }
    },
    {
      id: 'lora-fine-tuning',
      name: 'LoRA Fine-Tuning for Support Message Classification',
      short: 'LoRA Fine-Tuning',
      accent: 'green',
      date: 'November 2026',
      kind: 'LLM fine-tuning',
      status: 'Adapter on Hugging Face',
      github: 'https://github.com/UzmaSaiyed/llm-ticket-extraction',
      summary:
        'Fine-tuned Qwen2.5-1.5B with LoRA to classify support messages into 27 intents, returned as JSON, and served it as a FastAPI service in Docker.',
      headline: ['From 51% to 99%', 'on held-out messages.'],
      stats: [
        { value: 99, suffix: '%', label: 'exact match', note: '486 held-out messages, up from 51%' },
        { value: 94, suffix: '%', label: 'on a different writing style', note: '54 messages, up from 52%' },
        { value: 6, label: 'LoRA experiments', note: 'compared in MLflow' }
      ],
      problem:
        'The original model, even with the best prompt, matched the right intent about half the time. The question was how much fine-tuning helps, and whether it helps more than a simple baseline would.',
      steps: [
        { t: 'Fine-tune with LoRA', d: 'Qwen2.5-1.5B learns to return one of 27 intents as JSON.' },
        { t: 'Compare against a baseline', d: 'TF-IDF with logistic regression scores 97% on the same test but 70% on different wording.' },
        { t: 'Select on validation only', d: '6 LoRA experiments tracked in MLflow; the final model was chosen on validation scores only.' },
        { t: 'Serve with a guard', d: 'A FastAPI service in Docker validates output and returns "unknown" for labels outside the schema.' }
      ],
      decision: {
        title: 'Where the gain really is',
        body:
          'On the same test, the simple baseline is nearly as good (97% against 99%). On messages written in a different style it falls to 70% while the fine-tuned model holds 94%. The gain is mostly on new phrasing.'
      },
      stack: ['Python', 'PyTorch', 'Hugging Face', 'LoRA', 'Qwen2.5-1.5B', 'MLflow', 'FastAPI', 'Docker', 'Scikit-learn'],
      screen: {
        title: 'intent-classifier · /predict',
        lines: [
          ['dim', 'POST /predict'],
          ['txt', '{ "message": "where is my refund??" }'],
          ['dim', '› qwen2.5-1.5b + lora adapter'],
          ['ok', '{ "intent": "get_refund" }'],
          ['dim', 'POST /predict'],
          ['txt', '{ "message": "asdf qwerty" }'],
          ['warn', '{ "intent": "unknown" }'],
          ['dim', '— held-out exact match —'],
          ['ok', 'base 51%  →  lora 99%']
        ]
      }
    }
  ]
};
