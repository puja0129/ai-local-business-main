// Prisma 7 configuration file
export default {
  datasource: {
    url: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/ai_local_business",
  },
};
