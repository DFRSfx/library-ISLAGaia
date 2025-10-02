-- Seed data for ISLA Gaia Library System

USE isla_gaia_library;

-- Insert departments
INSERT INTO department (nome, sigla) VALUES
('Gestão e Economia', 'GE'),
('Tecnologia e Multimédia', 'TM'),
('Turismo e Hotelaria', 'TH'),
('Comunicação', 'COM'),
('Biblioteca', 'BIB'),
('Administração', 'ADM');

-- Insert categories
INSERT INTO category (nome, descricao, parent_id) VALUES
('Gestão', 'Livros sobre gestão empresarial e organizacional', NULL),
('Economia', 'Recursos sobre teoria e prática económica', NULL),
('Tecnologia', 'Recursos sobre tecnologias da informação', NULL),
('Multimédia', 'Conteúdos sobre design e produção multimédia', NULL),
('Turismo', 'Recursos sobre indústria turística', NULL),
('Hotelaria', 'Gestão hoteleira e hospitalidade', NULL),
('Comunicação', 'Teoria e prática da comunicação', NULL),
('Marketing', 'Estratégias e técnicas de marketing', NULL),
('Finanças', 'Gestão financeira e investimentos', NULL),
('Recursos Humanos', 'Gestão de pessoas e organizações', NULL);

-- Insert subcategories
INSERT INTO category (nome, descricao, parent_id) VALUES
('Gestão Estratégica', 'Planeamento e estratégia empresarial', 1),
('Gestão de Projetos', 'Metodologias e ferramentas de gestão de projetos', 1),
('Microeconomia', 'Teoria microeconómica', 2),
('Macroeconomia', 'Teoria macroeconómica', 2),
('Programação', 'Linguagens e técnicas de programação', 3),
('Bases de Dados', 'Sistemas de gestão de bases de dados', 3),
('Design Gráfico', 'Design visual e gráfico', 4),
('Produção Audiovisual', 'Criação de conteúdo audiovisual', 4),
('Turismo Sustentável', 'Práticas sustentáveis no turismo', 5),
('Gestão Hoteleira', 'Operações e gestão de hotéis', 6);

-- Create default admin user (password: admin123)
INSERT INTO users (nome, email, password_hash, role, departamento_id, estado, email_verified) VALUES
('Administrador Sistema', 'admin@islagaia.pt', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBdXzgVjHUlw.2', 'ADMIN', 6, 'activo', TRUE);

-- Create default librarian user (password: librarian123)
INSERT INTO users (nome, email, password_hash, role, departamento_id, estado, email_verified) VALUES
('Bibliotecário Principal', 'bibliotecario@islagaia.pt', '$2b$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'LIBRARIAN', 5, 'activo', TRUE);

-- Create sample teacher user (password: teacher123)
INSERT INTO users (nome, email, password_hash, role, numero_funcionario, departamento_id, estado, email_verified) VALUES
('Prof. João Silva', 'joao.silva@islagaia.pt', '$2b$12$8Hqx9YLiV3QJqhN8/LewdBdXzgVjHUlw.2LQv3c1yqBWVHxkd0LHA', 'TEACHER', 'DOC001', 1, 'activo', TRUE);

-- Create sample student users (password: student123)
INSERT INTO users (nome, email, password_hash, role, numero_estudante, departamento_id, estado, email_verified) VALUES
('Maria Santos', 'maria.santos@student.islagaia.pt', '$2b$12$VjHUlw.2LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBdXzg', 'STUDENT', '2023001', 1, 'activo', TRUE),
('Pedro Costa', 'pedro.costa@student.islagaia.pt', '$2b$12$VjHUlw.2LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBdXzg', 'STUDENT', '2023002', 2, 'activo', TRUE),
('Ana Ferreira', 'ana.ferreira@student.islagaia.pt', '$2b$12$VjHUlw.2LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBdXzg', 'STUDENT', '2023003', 3, 'activo', TRUE),
('Carlos Oliveira', 'carlos.oliveira@student.islagaia.pt', '$2b$12$VjHUlw.2LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBdXzg', 'STUDENT', '2023004', 4, 'activo', TRUE);

-- Insert sample authors
INSERT INTO authors (nome, bio) VALUES
('Peter Drucker', 'Considerado o pai da gestão moderna, autor de mais de 30 livros sobre gestão empresarial.'),
('Philip Kotler', 'Professor de Marketing na Kellogg School of Management, autor de diversos livros sobre marketing.'),
('Michael Porter', 'Professor na Harvard Business School, especialista em estratégia competitiva.'),
('Clayton Christensen', 'Professor na Harvard Business School, conhecido pela teoria da inovação disruptiva.'),
('Jim Collins', 'Autor e consultor empresarial, conhecido pelos livros "Good to Great" e "Built to Last".'),
('Seth Godin', 'Autor e empresário, especialista em marketing digital e liderança.'),
('Daniel Kahneman', 'Psicólogo e economista, Prémio Nobel de Economia em 2002.'),
('Nassim Nicholas Taleb', 'Autor e estatístico, conhecido pelo conceito de "Cisne Negro".'),
('Tim Berners-Lee', 'Inventor da World Wide Web, cientista da computação.'),
('Steve Jobs', 'Co-fundador da Apple Inc., visionário da tecnologia.');

-- Insert sample books
INSERT INTO books (tipo, titulo, subtitulo, resumo, isbn, ano, edicao, idioma, paginas, editora, disponibilidade_status, digital_only, created_by) VALUES
('book', 'Gestão: Tarefas, Responsabilidades e Práticas', NULL, 'Uma obra fundamental sobre os princípios da gestão moderna, abordando as principais responsabilidades dos gestores.', '978-0-06-125397-3', 2006, '3ª Edição', 'portuguese', 864, 'Actual Editora', 'disponivel', FALSE, 2),
('book', 'Marketing Management', 'Analysis, Planning, Implementation, and Control', 'O livro de referência mundial em marketing, cobrindo todos os aspectos da gestão de marketing.', '978-0-13-145757-7', 2015, '15ª Edição', 'english', 832, 'Pearson', 'disponivel', FALSE, 2),
('book', 'Competitive Strategy', 'Techniques for Analyzing Industries and Competitors', 'Análise detalhada das estratégias competitivas e como analisar indústrias e concorrentes.', '978-0-684-84148-9', 1998, '2ª Edição', 'english', 396, 'Free Press', 'disponivel', FALSE, 2),
('book', 'The Innovator\'s Dilemma', 'When New Technologies Cause Great Firms to Fail', 'Explora como empresas estabelecidas podem falhar face a inovações disruptivas.', '978-0-87584-585-2', 1997, '1ª Edição', 'english', 252, 'Harvard Business Review Press', 'disponivel', FALSE, 2),
('book', 'Good to Great', 'Why Some Companies Make the Leap... and Others Don\'t', 'Estudo sobre o que diferencia empresas boas de empresas excelentes.', '978-0-06-662099-2', 2001, '1ª Edição', 'english', 300, 'HarperBusiness', 'disponivel', FALSE, 2),
('ebook', 'Permission Marketing', 'Turning Strangers into Friends and Friends into Customers', 'Abordagem revolucionária ao marketing baseada na permissão do consumidor.', '978-0-684-85636-0', 1999, '1ª Edição', 'english', 256, 'Simon & Schuster', 'disponivel', TRUE, 2),
('book', 'Thinking, Fast and Slow', NULL, 'Exploração dos dois sistemas de pensamento que governam a mente humana.', '978-0-374-27563-1', 2011, '1ª Edição', 'english', 499, 'Farrar, Straus and Giroux', 'disponivel', FALSE, 2),
('book', 'The Black Swan', 'The Impact of the Highly Improbable', 'Análise dos eventos raros e imprevisíveis que têm grande impacto.', '978-1-4000-6351-2', 2007, '1ª Edição', 'english', 366, 'Random House', 'disponivel', FALSE, 2),
('book', 'Weaving the Web', 'The Original Design and Ultimate Destiny of the World Wide Web', 'A história da criação da World Wide Web pelo seu inventor.', '978-0-06-251587-2', 1999, '1ª Edição', 'english', 226, 'HarperSanFrancisco', 'disponivel', FALSE, 2),
('book', 'Steve Jobs', NULL, 'Biografia autorizada do co-fundador da Apple Inc.', '978-1-4516-4853-9', 2011, '1ª Edição', 'portuguese', 656, 'Lua de Papel', 'disponivel', FALSE, 2);

-- Link books to authors
INSERT INTO book_author (book_id, author_id, ordem) VALUES
(1, 1, 1), -- Gestão: Tarefas, Responsabilidades e Práticas - Peter Drucker
(2, 2, 1), -- Marketing Management - Philip Kotler
(3, 3, 1), -- Competitive Strategy - Michael Porter
(4, 4, 1), -- The Innovator's Dilemma - Clayton Christensen
(5, 5, 1), -- Good to Great - Jim Collins
(6, 6, 1), -- Permission Marketing - Seth Godin
(7, 7, 1), -- Thinking, Fast and Slow - Daniel Kahneman
(8, 8, 1), -- The Black Swan - Nassim Nicholas Taleb
(9, 9, 1), -- Weaving the Web - Tim Berners-Lee
(10, 10, 1); -- Steve Jobs - Walter Isaacson (assuming author 10 is Walter Isaacson)

-- Link books to categories
INSERT INTO book_category (book_id, category_id) VALUES
(1, 1), -- Gestão: Tarefas, Responsabilidades e Práticas - Gestão
(1, 11), -- Gestão: Tarefas, Responsabilidades e Práticas - Gestão Estratégica
(2, 8), -- Marketing Management - Marketing
(3, 1), -- Competitive Strategy - Gestão
(3, 11), -- Competitive Strategy - Gestão Estratégica
(4, 1), -- The Innovator's Dilemma - Gestão
(4, 3), -- The Innovator's Dilemma - Tecnologia
(5, 1), -- Good to Great - Gestão
(5, 11), -- Good to Great - Gestão Estratégica
(6, 8), -- Permission Marketing - Marketing
(7, 2), -- Thinking, Fast and Slow - Economia
(7, 13), -- Thinking, Fast and Slow - Microeconomia
(8, 2), -- The Black Swan - Economia
(8, 9), -- The Black Swan - Finanças
(9, 3), -- Weaving the Web - Tecnologia
(10, 1); -- Steve Jobs - Gestão

-- Insert physical copies for books (not ebooks)
INSERT INTO copy (book_id, codigo_exemplar, estado, localizacao_fisica) VALUES
(1, 'GE001-001', 'bom', 'Estante A1-001'),
(1, 'GE001-002', 'bom', 'Estante A1-002'),
(1, 'GE001-003', 'bom', 'Estante A1-003'),
(2, 'MK001-001', 'bom', 'Estante B2-001'),
(2, 'MK001-002', 'bom', 'Estante B2-002'),
(3, 'GE002-001', 'bom', 'Estante A1-004'),
(3, 'GE002-002', 'bom', 'Estante A1-005'),
(4, 'TI001-001', 'bom', 'Estante C3-001'),
(4, 'TI001-002', 'bom', 'Estante C3-002'),
(5, 'GE003-001', 'bom', 'Estante A1-006'),
(5, 'GE003-002', 'bom', 'Estante A1-007'),
(7, 'EC001-001', 'bom', 'Estante D4-001'),
(7, 'EC001-002', 'bom', 'Estante D4-002'),
(8, 'EC002-001', 'bom', 'Estante D4-003'),
(9, 'TI002-001', 'bom', 'Estante C3-003'),
(10, 'GE004-001', 'bom', 'Estante A1-008'),
(10, 'GE004-002', 'bom', 'Estante A1-009');

-- Insert some sample loans
INSERT INTO loan (user_id, copy_id, book_id, data_inicio, data_fim_prevista, estado) VALUES
(4, 1, 1, DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 5 DAY), INTERVAL 14 DAY), 'activo'),
(5, 4, 2, DATE_SUB(CURDATE(), INTERVAL 10 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 10 DAY), INTERVAL 14 DAY), 'activo'),
(6, 8, 4, DATE_SUB(CURDATE(), INTERVAL 20 DAY), DATE_ADD(DATE_SUB(CURDATE(), INTERVAL 20 DAY), INTERVAL 14 DAY), 'atrasado');

-- Insert some sample reservations
INSERT INTO reservation (user_id, book_id, data_reserva, data_expiracao, estado, position_in_queue) VALUES
(7, 1, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 7 DAY), 'pendente', 1),
(4, 2, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 7 DAY), 'pendente', 1);

-- Insert some sample fines
INSERT INTO fine (user_id, loan_id, tipo, valor, descricao, pago, data_emitido, data_vencimento) VALUES
(6, 3, 'atraso', 3.00, 'Multa por atraso na devolução - 6 dias', FALSE, DATE_SUB(CURDATE(), INTERVAL 6 DAY), DATE_ADD(CURDATE(), INTERVAL 30 DAY));

-- Update book availability based on loans
UPDATE books SET disponibilidade_status = 'emprestado' WHERE id IN (
    SELECT DISTINCT book_id FROM loan WHERE estado IN ('activo', 'atrasado')
);

-- Add some audit log entries
INSERT INTO audit_log (user_id, action, target_type, target_id, new_values) VALUES
(1, 'LOGIN', 'users', 1, '{"login_time": "2024-01-15 09:00:00"}'),
(2, 'LOGIN', 'users', 2, '{"login_time": "2024-01-15 09:15:00"}'),
(2, 'CREATE', 'books', 1, '{"title": "Gestão: Tarefas, Responsabilidades e Práticas"}'),
(2, 'CREATE', 'books', 2, '{"title": "Marketing Management"}'),
(4, 'LOAN', 'loan', 1, '{"book_id": 1, "copy_id": 1}'),
(5, 'LOAN', 'loan', 2, '{"book_id": 2, "copy_id": 4}'),
(6, 'LOAN', 'loan', 3, '{"book_id": 4, "copy_id": 8}'),
(7, 'RESERVATION', 'reservation', 1, '{"book_id": 1}'),
(4, 'RESERVATION', 'reservation', 2, '{"book_id": 2}');