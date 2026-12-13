interface SkillsRecord {
  id: string;
  title: string; // write code
  slug: string; // write-code (url friendly)
  description: string;
  category: string;
  tags: string[];
  installCommand: string;
  createdAt: string | null;
  authClerkId: string | null;
  authEmail: string | null;
}
