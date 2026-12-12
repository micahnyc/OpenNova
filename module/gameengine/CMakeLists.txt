##########################################################################################
#                                                                                        #
# GameEngine module for OpenSpace                                                        #
#                                                                                        #
# Copyright (c) 2026 OpenNova contributors                                               #
# SPDX-License-Identifier: MIT                                                           #
#                                                                                        #
##########################################################################################

include(${PROJECT_SOURCE_DIR}/support/cmake/module_definition.cmake)

set(HEADER_FILES
  gameenginemodule.h
  body/bodyrotation.h
  body/bodytranslation.h
  io/modelreaderpacked.h
  rendering/renderablescreenmarker.h
  rendering/renderablespacedust.h
)
source_group("Header Files" FILES ${HEADER_FILES})

set(SOURCE_FILES
  gameenginemodule.cpp
  body/bodyrotation.cpp
  body/bodytranslation.cpp
  io/modelreaderpacked.cpp
  rendering/renderablescreenmarker.cpp
  rendering/renderablespacedust.cpp
)
source_group("Source Files" FILES ${SOURCE_FILES})

create_new_module(
  "GameEngine"
  gameengine_module
  ${HEADER_FILES} ${SOURCE_FILES}
)

# The key for packed models (see io/modelreaderpacked.h): a file holding 64 hex digits.
# It is built into the module, masked, and never belongs in source control. Without it,
# the module refuses packed models.
set(GAMEENGINE_PACK_KEY_FILE "" CACHE FILEPATH "File with the 256-bit key for packed models, as hex")
set(GAMEENGINE_HAS_PACK_KEY "false")
set(GAMEENGINE_PACK_KEY_BYTES "")
if (GAMEENGINE_PACK_KEY_FILE)
  if (NOT EXISTS "${GAMEENGINE_PACK_KEY_FILE}")
    message(FATAL_ERROR "GAMEENGINE_PACK_KEY_FILE ${GAMEENGINE_PACK_KEY_FILE} doesn't exist")
  endif ()
  set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS "${GAMEENGINE_PACK_KEY_FILE}")
  file(READ "${GAMEENGINE_PACK_KEY_FILE}" key)
  string(STRIP "${key}" key)
  string(LENGTH "${key}" length)
  if (NOT key MATCHES "^[0-9a-fA-F]+$" OR NOT length EQUAL 64)
    message(FATAL_ERROR "${GAMEENGINE_PACK_KEY_FILE} must hold 64 hex digits")
  endif ()
  foreach (i RANGE 31)
    math(EXPR offset "${i} * 2")
    string(SUBSTRING "${key}" ${offset} 2 hex)
    math(EXPR masked "0x${hex} ^ ((${i} * 167 + 91) % 256)" OUTPUT_FORMAT HEXADECIMAL)
    string(APPEND GAMEENGINE_PACK_KEY_BYTES "${masked}, ")
  endforeach ()
  set(GAMEENGINE_HAS_PACK_KEY "true")
  message(STATUS "GameEngine: packed models enabled")
else ()
  foreach (i RANGE 31)
    string(APPEND GAMEENGINE_PACK_KEY_BYTES "0, ")
  endforeach ()
endif ()
configure_file(
  "${CMAKE_CURRENT_SOURCE_DIR}/io/packkey.h.in"
  "${CMAKE_CURRENT_BINARY_DIR}/gameengine_packkey.h"
)
target_include_directories(${gameengine_module} PRIVATE "${CMAKE_CURRENT_BINARY_DIR}")
