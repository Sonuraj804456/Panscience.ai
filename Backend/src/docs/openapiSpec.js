const openapiSpec = {
  openapi: '3.0.4',
  info: {
    title: 'Task Manager API',
    version: '1.0.0',
    description: 'REST API for task management, user administration, and PDF document uploads.'
  },
  servers: [
    {
      url: '/',
      description: 'Same origin'
    }
  ],
  tags: [
    { name: 'Health', description: 'Service health checks' },
    { name: 'Auth', description: 'Registration, login, and current user' },
    { name: 'Users', description: 'User administration' },
    { name: 'Tasks', description: 'Task CRUD and document handling' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    },
    schemas: {
      ApiResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' }
        }
      },
      AuthUser: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '6645c01234567890abcdef12' },
          name: { type: 'string', example: 'Sonu Kumar' },
          email: { type: 'string', format: 'email', example: 'sonu@example.com' },
          role: { type: 'string', enum: ['user', 'admin'], example: 'user' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      AuthTokenResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Login successful' },
          token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
          user: { $ref: '#/components/schemas/AuthUser' }
        }
      },
      HealthResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Task Manager API is healthy.' }
        }
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['user', 'admin'] },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      UserListResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 1 },
          pages: { type: 'integer', example: 1 },
          users: {
            type: 'array',
            items: { $ref: '#/components/schemas/User' }
          }
        }
      },
      Document: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          originalName: { type: 'string', example: 'specification.pdf' },
          fileName: { type: 'string', example: '1715850000000-specification.pdf' },
          mimeType: { type: 'string', example: 'application/pdf' },
          size: { type: 'integer', example: 24512 },
          storagePath: { type: 'string', example: '/app/uploads/tasks/6645c01234567890abcdef12/specification.pdf' },
          uploadedAt: { type: 'string', format: 'date-time' }
        }
      },
      Task: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
          status: { type: 'string', enum: ['todo', 'in-progress', 'done'] },
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
          dueDate: { type: 'string', format: 'date-time', nullable: true },
          assignedTo: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/User' }] },
          createdBy: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/User' }] },
          documents: {
            type: 'array',
            items: { $ref: '#/components/schemas/Document' }
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      TaskListResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 1 },
          pages: { type: 'integer', example: 1 },
          tasks: {
            type: 'array',
            items: { $ref: '#/components/schemas/Task' }
          }
        }
      },
      TaskDocumentListResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          taskId: { type: 'string' },
          documents: {
            type: 'array',
            items: { $ref: '#/components/schemas/Document' }
          }
        }
      },
      RegisterRequest: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Sonu Kumar' },
          email: { type: 'string', format: 'email', example: 'sonu@example.com' },
          password: { type: 'string', example: '12345678' },
          role: { type: 'string', enum: ['user', 'admin'], example: 'user' }
        }
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'sonu@example.com' },
          password: { type: 'string', example: '12345678' }
        }
      },
      CreateUserRequest: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Test User' },
          email: { type: 'string', format: 'email', example: 'test@example.com' },
          password: { type: 'string', example: '12345678' },
          role: { type: 'string', enum: ['user', 'admin'], example: 'user' }
        }
      },
      UpdateUserRequest: {
        type: 'object',
        properties: {
          name: { type: 'string', example: 'Updated User' },
          email: { type: 'string', format: 'email', example: 'updated@example.com' },
          password: { type: 'string', example: 'newpassword123' },
          role: { type: 'string', enum: ['user', 'admin'], example: 'admin' }
        }
      },
      CreateTaskRequest: {
        type: 'object',
        required: ['title', 'assignedTo'],
        properties: {
          title: { type: 'string', example: 'Prepare project plan' },
          description: { type: 'string', example: 'Create the initial project plan.' },
          status: { type: 'string', enum: ['todo', 'in-progress', 'done'], example: 'todo' },
          priority: { type: 'string', enum: ['low', 'medium', 'high'], example: 'medium' },
          dueDate: { type: 'string', format: 'date-time', example: '2026-05-20T00:00:00.000Z' },
          assignedTo: { type: 'string', example: '6645c01234567890abcdef12' },
          documents: {
            type: 'array',
            items: { $ref: '#/components/schemas/Document' }
          }
        }
      },
      UpdateTaskRequest: {
        type: 'object',
        properties: {
          title: { type: 'string', example: 'Prepare final project plan' },
          description: { type: 'string', example: 'Updated project description.' },
          status: { type: 'string', enum: ['todo', 'in-progress', 'done'], example: 'in-progress' },
          priority: { type: 'string', enum: ['low', 'medium', 'high'], example: 'high' },
          dueDate: { type: 'string', format: 'date-time', example: '2026-05-25T00:00:00.000Z' },
          assignedTo: { type: 'string', example: '6645c01234567890abcdef12' },
          documents: {
            type: 'array',
            items: { $ref: '#/components/schemas/Document' }
          }
        }
      }
    }
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Check service health',
        responses: {
          200: {
            description: 'Service is healthy',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HealthResponse' }
              }
            }
          }
        }
      }
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RegisterRequest' }
            }
          }
        },
        responses: {
          201: {
            description: 'User registered successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AuthTokenResponse' }
              }
            }
          }
        }
      }
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login and receive a JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' }
            }
          }
        },
        responses: {
          200: {
            description: 'Login successful',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AuthTokenResponse' }
              }
            }
          }
        }
      }
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Fetch the current authenticated user',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Current user profile',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    user: { $ref: '#/components/schemas/AuthUser' }
                  }
                }
              }
            }
          }
        }
      }
    },
    '/api/users': {
      get: {
        tags: ['Users'],
        summary: 'List users',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          { name: 'search', in: 'query', schema: { type: 'string' } }
        ],
        responses: {
          200: {
            description: 'Paginated list of users',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/UserListResponse' }
              }
            }
          }
        }
      },
      post: {
        tags: ['Users'],
        summary: 'Create a user',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateUserRequest' }
            }
          }
        },
        responses: {
          201: { description: 'User created successfully' }
        }
      }
    },
    '/api/users/{id}': {
      get: {
        tags: ['Users'],
        summary: 'Get a user by id',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
        ],
        responses: {
          200: { description: 'User details returned' }
        }
      },
      put: {
        tags: ['Users'],
        summary: 'Update a user',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateUserRequest' }
            }
          }
        },
        responses: {
          200: { description: 'User updated successfully' }
        }
      },
      delete: {
        tags: ['Users'],
        summary: 'Delete a user',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
        ],
        responses: {
          200: { description: 'User deleted successfully' }
        }
      }
    },
    '/api/tasks': {
      get: {
        tags: ['Tasks'],
        summary: 'List tasks',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['todo', 'in-progress', 'done'] } },
          { name: 'priority', in: 'query', schema: { type: 'string', enum: ['low', 'medium', 'high'] } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'assignedTo', in: 'query', schema: { type: 'string' } },
          { name: 'createdBy', in: 'query', schema: { type: 'string' } },
          { name: 'dueBefore', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'dueAfter', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'sortBy', in: 'query', schema: { type: 'string', example: 'createdAt' } },
          { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } }
        ],
        responses: {
          200: {
            description: 'Paginated list of tasks',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/TaskListResponse' }
              }
            }
          }
        }
      },
      post: {
        tags: ['Tasks'],
        summary: 'Create a task',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateTaskRequest' }
            }
          }
        },
        responses: {
          201: { description: 'Task created successfully' }
        }
      }
    },
    '/api/tasks/{id}': {
      get: {
        tags: ['Tasks'],
        summary: 'Get a task by id',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
        ],
        responses: {
          200: {
            description: 'Task details returned',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    task: { $ref: '#/components/schemas/Task' }
                  }
                }
              }
            }
          }
        }
      },
      put: {
        tags: ['Tasks'],
        summary: 'Update a task',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateTaskRequest' }
            }
          }
        },
        responses: {
          200: { description: 'Task updated successfully' }
        }
      },
      delete: {
        tags: ['Tasks'],
        summary: 'Delete a task',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
        ],
        responses: {
          200: { description: 'Task deleted successfully' }
        }
      }
    },
    '/api/tasks/{id}/documents': {
      get: {
        tags: ['Tasks'],
        summary: 'List documents attached to a task',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
        ],
        responses: {
          200: {
            description: 'Task document metadata',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/TaskDocumentListResponse' }
              }
            }
          }
        }
      },
      post: {
        tags: ['Tasks'],
        summary: 'Upload up to 3 PDF documents to a task',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
        ],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  documents: {
                    type: 'array',
                    items: { type: 'string', format: 'binary' }
                  }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Documents uploaded successfully' }
        }
      }
    },
    '/api/tasks/{id}/documents/{documentId}': {
      get: {
        tags: ['Tasks'],
        summary: 'Download a task document',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'documentId', in: 'path', required: true, schema: { type: 'string' } }
        ],
        responses: {
          200: {
            description: 'PDF file download'
          }
        }
      }
    }
  }
};

module.exports = openapiSpec;
