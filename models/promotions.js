'use strict';

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Promotion = sequelize.define('Promotion', {
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        comment: 'Nome da promoção (Ex: Black Friday, Leve Mais Pague Menos)'
    },
    discount_type: {
        type: DataTypes.ENUM('PERCENTAGE', 'FIXED'),
        allowNull: false,
        defaultValue: 'PERCENTAGE',
        comment: 'PERCENTAGE (Porcentagem, ex: 10%) ou FIXED (Valor fixo, ex: R$ 5,00)'
    },
    discount_value: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        comment: 'O valor numérico do desconto'
    },
    start_date: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: sequelize.literal('CURRENT_TIMESTAMP')
    },
    end_date: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'Se for null, a promoção não tem data para acabar'
    },
    status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'Ativo' // Pode ser 'Ativo' ou 'Inativo'
    }
}, {
    tableName: 'promotions',
    timestamps: true, // Necessário para o paranoid funcionar
    paranoid: true    // ⚠️ DELEÇÃO LÓGICA ATIVADA! Se deletar, ele preenche a coluna deletedAt
});

// ==========================================
// BLOCO DE ASSOCIAÇÕES
// ==========================================
Promotion.associate = function(models) {
    // 1. A Promoção pertence a uma Loja (Isolamento de dados)
    Promotion.belongsTo(models.Store, {
        foreignKey: 'storeId',
        as: 'store'
    });

    // 2. Opcional/Avançado: Uma Promoção pode estar ligada a vários Produtos
    // Se você quiser que o desconto seja só em alguns itens, descomente isso depois!
    
    Promotion.belongsToMany(models.Product, {
        through: 'PromotionProducts', // Cria uma tabela intermediária automaticamente
        as: 'products',
        foreignKey: 'promotionId'
    });
    
};

module.exports = Promotion;